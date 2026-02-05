import { databasePool } from "../db/pool.js";
import { AppError } from "../utils/errors.js";

type TicketType = {
  id: string;
  eventId: string;
  name: string;
  priceCents: number;
  totalQuantity: number;
  remainingQuantity: number;
};

async function requireEvent(eventId: string) {
  const eventResult = await databasePool.query("SELECT id FROM events WHERE id = $1", [eventId]);
  if ((eventResult.rowCount ?? 0) === 0) throw new AppError(404, "NOT_FOUND", "Event not found");
}

export async function getTicketTypeById(ticketTypeId: string): Promise<TicketType> {
  const result = await databasePool.query<TicketType>(
    `
      SELECT
        id,
        event_id AS "eventId",
        name,
        price_cents AS "priceCents",
        total_quantity AS "totalQuantity",
        remaining_quantity AS "remainingQuantity"
      FROM ticket_types
      WHERE id = $1
    `,
    [ticketTypeId]
  );
  const ticketType = result.rows[0];
  if (!ticketType) throw new AppError(404, "NOT_FOUND", "Ticket type not found");
  return ticketType;
}

export async function createTicketType(input: {
  eventId: string;
  name: string;
  priceCents: number;
  totalQuantity: number;
  remainingQuantity?: number;
}): Promise<TicketType> {
  await requireEvent(input.eventId);

  const remainingQuantity = input.remainingQuantity ?? input.totalQuantity;
  if (remainingQuantity > input.totalQuantity) {
    throw new AppError(400, "VALIDATION_ERROR", "remainingQuantity must be less than or equal to totalQuantity");
  }

  const result = await databasePool.query<TicketType>(
    `
      INSERT INTO ticket_types (event_id, name, price_cents, total_quantity, remaining_quantity)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        event_id AS "eventId",
        name,
        price_cents AS "priceCents",
        total_quantity AS "totalQuantity",
        remaining_quantity AS "remainingQuantity"
    `,
    [input.eventId, input.name.trim(), input.priceCents, input.totalQuantity, remainingQuantity]
  );
  return result.rows[0];
}

export async function updateTicketType(
  ticketTypeId: string,
  input: { name?: string; priceCents?: number; totalQuantity?: number; remainingQuantity?: number }
): Promise<TicketType> {
  const existing = await getTicketTypeById(ticketTypeId);

  const nextTotal = input.totalQuantity ?? existing.totalQuantity;
  const nextRemaining = input.remainingQuantity ?? existing.remainingQuantity;

  if (nextRemaining > nextTotal) {
    throw new AppError(400, "VALIDATION_ERROR", "remainingQuantity must be less than or equal to totalQuantity");
  }

  const result = await databasePool.query<TicketType>(
    `
      UPDATE ticket_types
      SET
        name = COALESCE($1, name),
        price_cents = COALESCE($2, price_cents),
        total_quantity = COALESCE($3, total_quantity),
        remaining_quantity = COALESCE($4, remaining_quantity)
      WHERE id = $5
      RETURNING
        id,
        event_id AS "eventId",
        name,
        price_cents AS "priceCents",
        total_quantity AS "totalQuantity",
        remaining_quantity AS "remainingQuantity"
    `,
    [
      input.name?.trim() ?? null,
      input.priceCents ?? null,
      input.totalQuantity ?? null,
      input.remainingQuantity ?? null,
      ticketTypeId
    ]
  );
  return result.rows[0];
}

export async function deleteTicketType(ticketTypeId: string): Promise<{ deletedTicketTypeId: string }> {
  try {
    const result = await databasePool.query("DELETE FROM ticket_types WHERE id = $1 RETURNING id", [ticketTypeId]);
    if ((result.rowCount ?? 0) === 0) throw new AppError(404, "NOT_FOUND", "Ticket type not found");
    return { deletedTicketTypeId: ticketTypeId };
  } catch (error: any) {
    if (error?.code === "23503") {
      throw new AppError(409, "CONFLICT", "Ticket type is in use");
    }
    throw error;
  }
}
