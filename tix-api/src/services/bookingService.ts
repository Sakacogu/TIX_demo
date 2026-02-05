import type { PoolClient } from "pg";
import { databasePool } from "../db/pool.js";
import { AppError } from "../utils/errors.js";

type TicketTypeRow = {
  id: string;
  event_id: string;
  name: string;
  price_cents: number;
  remaining_quantity: number;
};

type BookingRow = {
  id: string;
  user_id: string;
  event_id: string;
  status: "CONFIRMED" | "CANCELLED";
  total_price_cents: number;
  created_at: string;
  cancelled_at: string | null;
  refunded_at: string | null;
};

function requireNotPastEvent(startsAt: Date) {
  if (startsAt.getTime() <= Date.now()) {
    throw new AppError(400, "BUSINESS_RULE_VIOLATION", "Cannot book tickets for a past event");
  }
}

function requireCancellable(startsAt: Date) {
  const millisecondsUntilEvent = startsAt.getTime() - Date.now();
  const millisecondsIn24Hours = 24 * 60 * 60 * 1000;

  if (millisecondsUntilEvent < millisecondsIn24Hours) {
    throw new AppError(400, "BUSINESS_RULE_VIOLATION", "Cancellation is only allowed more than 24 hours before the event");
  }
}

function requireSuccessfulPayment(paymentToken: string) {
  if (paymentToken.trim().toLowerCase() === "fail") {
    throw new AppError(402, "PAYMENT_FAILED", "Payment failed");
  }
}

export async function createBooking(
  userId: string,
  input: { eventId: string; paymentToken: string; items: Array<{ ticketTypeId: string; quantity: number }> }
) {
  const uniqueTicketTypeIds = new Set(input.items.map((item) => item.ticketTypeId));
  if (uniqueTicketTypeIds.size !== input.items.length) {
    throw new AppError(400, "VALIDATION_ERROR", "Duplicate ticketTypeId values are not allowed");
  }

  const client = await databasePool.connect();
  try {
    await client.query("BEGIN");

        const requestedTicketTypeIds = input.items.map((item) => item.ticketTypeId);

        const ticketTypesResult = await client.query<TicketTypeRow>(
          `
            SELECT id, event_id, name, price_cents, remaining_quantity
            FROM ticket_types
            WHERE id = ANY($1::uuid[])
            FOR UPDATE
          `,
          [requestedTicketTypeIds]
        );

    const eventResult = await client.query<{ id: string; starts_at: string }>(
      "SELECT id, starts_at FROM events WHERE id = $1",
      [input.eventId]
    );
    const event = eventResult.rows[0];
    if (!event) throw new AppError(404, "NOT_FOUND", "Event not found");

    const startsAt = new Date(event.starts_at);
    requireNotPastEvent(startsAt);

    if (ticketTypesResult.rowCount !== requestedTicketTypeIds.length) {
      throw new AppError(400, "VALIDATION_ERROR", "One or more ticketTypeId values are invalid");
    }

    for (const ticketType of ticketTypesResult.rows) {
      if (ticketType.event_id !== input.eventId) {
        throw new AppError(400, "VALIDATION_ERROR", "Ticket type does not belong to the specified event");
      }
    }

    let totalPriceCents = 0;
    const bookingItems = input.items.map((item) => {
      const ticketType = ticketTypesResult.rows.find((row) => row.id === item.ticketTypeId);
      if (!ticketType) throw new AppError(500, "INTERNAL_SERVER_ERROR", "Ticket type lookup failed");

      if (item.quantity > ticketType.remaining_quantity) {
        throw new AppError(400, "BUSINESS_RULE_VIOLATION", `Not enough tickets available for: ${ticketType.name}`);
      }

      const lineTotalCents = item.quantity * ticketType.price_cents;
      totalPriceCents += lineTotalCents;

      return {
        ticketTypeId: ticketType.id,
        ticketTypeName: ticketType.name,
        quantity: item.quantity,
        unitPriceCents: ticketType.price_cents,
        lineTotalCents
      };
    });

    requireSuccessfulPayment(input.paymentToken);

    const bookingResult = await client.query<BookingRow>(
      `
        INSERT INTO bookings (user_id, event_id, status, total_price_cents)
        VALUES ($1, $2, 'CONFIRMED', $3)
        RETURNING id, user_id, event_id, status, total_price_cents, created_at, cancelled_at, refunded_at
      `,
      [userId, input.eventId, totalPriceCents]
    );

    const booking = bookingResult.rows[0];

    for (const bookingItem of bookingItems) {
      await client.query(
        `
          INSERT INTO booking_items (booking_id, ticket_type_id, quantity, unit_price_cents, line_total_cents)
          VALUES ($1, $2, $3, $4, $5)
        `,
        [booking.id, bookingItem.ticketTypeId, bookingItem.quantity, bookingItem.unitPriceCents, bookingItem.lineTotalCents]
      );

      await client.query(
        "UPDATE ticket_types SET remaining_quantity = remaining_quantity - $1 WHERE id = $2",
        [bookingItem.quantity, bookingItem.ticketTypeId]
      );
    }

    const totalTicketsPurchased = bookingItems.reduce((sum, item) => sum + item.quantity, 0);
    await client.query("UPDATE events SET tickets_sold = tickets_sold + $1 WHERE id = $2", [
      totalTicketsPurchased,
      input.eventId
    ]);

    await client.query("COMMIT");

    return {
      booking: {
        id: booking.id,
        eventId: booking.event_id,
        status: booking.status,
        totalPriceCents: booking.total_price_cents,
        createdAt: booking.created_at
      },
      items: bookingItems
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function listBookingsForUser(userId: string) {
  const bookingsResult = await databasePool.query(
    `
      SELECT
        b.id,
        b.status,
        b.total_price_cents AS "totalPriceCents",
        b.created_at AS "createdAt",
        b.cancelled_at AS "cancelledAt",
        e.id AS "eventId",
        e.title AS "eventTitle",
        e.starts_at AS "eventStartsAt",
        v.name AS "venueName",
        v.city AS "venueCity"
      FROM bookings b
      JOIN events e ON e.id = b.event_id
      JOIN venues v ON v.id = e.venue_id
      WHERE b.user_id = $1
      ORDER BY b.created_at DESC
    `,
    [userId]
  );

  const bookingIds = bookingsResult.rows.map((row) => row.id);
  if (bookingIds.length === 0) return [];

  const itemsResult = await databasePool.query(
    `
      SELECT
        bi.booking_id AS "bookingId",
        tt.name AS "ticketTypeName",
        bi.quantity,
        bi.unit_price_cents AS "unitPriceCents",
        bi.line_total_cents AS "lineTotalCents"
      FROM booking_items bi
      JOIN ticket_types tt ON tt.id = bi.ticket_type_id
      WHERE bi.booking_id = ANY($1::uuid[])
      ORDER BY bi.booking_id, tt.name
    `,
    [bookingIds]
  );

  const itemsByBookingId = new Map<string, any[]>();
  for (const item of itemsResult.rows) {
    const list = itemsByBookingId.get(item.bookingId) ?? [];
    list.push(item);
    itemsByBookingId.set(item.bookingId, list);
  }

  return bookingsResult.rows.map((booking) => ({
    ...booking,
    items: itemsByBookingId.get(booking.id) ?? []
  }));
}

export async function cancelBookingInternal(client: PoolClient, userId: string, bookingId: string) {
  const bookingResult = await client.query<{
    id: string;
    user_id: string;
    status: "CONFIRMED" | "CANCELLED";
    event_id: string;
    starts_at: string;
  }>(
    `
      SELECT
        b.id,
        b.user_id,
        b.status,
        b.event_id,
        e.starts_at
      FROM bookings b
      JOIN events e ON e.id = b.event_id
      WHERE b.id = $1
      FOR UPDATE
    `,
    [bookingId]
  );

  const booking = bookingResult.rows[0];
  if (!booking) throw new AppError(404, "NOT_FOUND", "Booking not found");
  if (booking.user_id !== userId) throw new AppError(403, "FORBIDDEN", "Booking does not belong to this user");
  if (booking.status !== "CONFIRMED") throw new AppError(400, "BUSINESS_RULE_VIOLATION", "Booking is already cancelled");

  const startsAt = new Date(booking.starts_at);
  requireCancellable(startsAt);

  const bookingItemsResult = await client.query<{ ticket_type_id: string; quantity: number }>(
    "SELECT ticket_type_id, quantity FROM booking_items WHERE booking_id = $1",
    [bookingId]
  );

  const ticketTypeIds = bookingItemsResult.rows.map((row) => row.ticket_type_id);
  if (ticketTypeIds.length > 0) {
    await client.query(
      "SELECT id FROM ticket_types WHERE id = ANY($1::uuid[]) FOR UPDATE",
      [ticketTypeIds]
    );
  }

  for (const item of bookingItemsResult.rows) {
    await client.query(
      "UPDATE ticket_types SET remaining_quantity = remaining_quantity + $1 WHERE id = $2",
      [item.quantity, item.ticket_type_id]
    );
  }

  const totalTicketsReturned = bookingItemsResult.rows.reduce((sum, row) => sum + row.quantity, 0);
  await client.query("UPDATE events SET tickets_sold = GREATEST(tickets_sold - $1, 0) WHERE id = $2", [
    totalTicketsReturned,
    booking.event_id
  ]);

  await client.query(
    `
      UPDATE bookings
      SET status = 'CANCELLED', cancelled_at = now(), refunded_at = now()
      WHERE id = $1
    `,
    [bookingId]
  );

  return { bookingId, status: "CANCELLED" as const };
}

export async function cancelBooking(userId: string, bookingId: string) {
  const client = await databasePool.connect();
  try {
    await client.query("BEGIN");
    const result = await cancelBookingInternal(client, userId, bookingId);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
