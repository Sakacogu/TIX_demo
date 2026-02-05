import { databasePool } from "../db/pool.js";
import { AppError } from "../utils/errors.js";
import type { EventListQuery } from "../schemas/eventSchemas.js";

function clamp(value: number, minValue: number, maxValue: number): number {
  return Math.min(Math.max(value, minValue), maxValue);
}

export async function listUpcomingEvents(query: EventListQuery) {
  const whereClauses: string[] = ["e.starts_at > now()"];
  const parameters: Array<string | number> = [];
  let parameterIndex = 1;

  const addWhereEquals = (sqlFragment: string, value: string | number) => {
    whereClauses.push(`${sqlFragment} = $${parameterIndex}`);
    parameters.push(value);
    parameterIndex += 1;
  };

  if (query.categoryId) addWhereEquals("e.category_id", Number(query.categoryId));
  if (query.venueId) addWhereEquals("e.venue_id", Number(query.venueId));
  if (query.city) {
    whereClauses.push(`v.city ILIKE $${parameterIndex}`);
    parameters.push(`%${query.city.trim()}%`);
    parameterIndex += 1;
  }

  if (query.fromDate) {
    whereClauses.push(`e.starts_at >= $${parameterIndex}`);
    parameters.push(query.fromDate);
    parameterIndex += 1;
  }

  if (query.toDate) {
    whereClauses.push(`e.starts_at <= $${parameterIndex}`);
    parameters.push(query.toDate);
    parameterIndex += 1;
  }

  const sortBy = query.sortBy ?? "date";
  const sortOrder = query.sortOrder ?? (sortBy === "popularity" ? "desc" : "asc");

  const orderByClause =
    sortBy === "date"
      ? `e.starts_at ${sortOrder}`
      : sortBy === "price"
        ? `min_price_cents ${sortOrder}`
        : `e.tickets_sold ${sortOrder}`;

  const limit = query.limit ? clamp(Number(query.limit), 0, 100) : 50;
  const offset = query.offset ? Math.max(Number(query.offset), 0) : 0;

  const sql = `
    SELECT
      e.id,
      e.title,
      e.description,
      e.starts_at AS "startsAt",
      e.tickets_sold AS "ticketsSold",
      v.id AS "venueId",
      v.name AS "venueName",
      v.city AS "city",
      c.id AS "categoryId",
      c.name AS "categoryName",
      COALESCE(MIN(tt.price_cents), 0) AS min_price_cents,
      COALESCE(MIN(tt.price_cents), 0) AS "minPriceCents"
    FROM events e
    JOIN venues v ON v.id = e.venue_id
    JOIN categories c ON c.id = e.category_id
    LEFT JOIN ticket_types tt ON tt.event_id = e.id
    WHERE ${whereClauses.join(" AND ")}
    GROUP BY e.id, v.id, c.id
    ORDER BY ${orderByClause}
    LIMIT $${parameterIndex} OFFSET $${parameterIndex + 1}
  `;

  parameters.push(limit, offset);

  const result = await databasePool.query(sql, parameters);

  return result.rows;
}

export async function getEventDetails(eventId: string) {
  const eventResult = await databasePool.query(
    `
      SELECT
        e.id,
        e.title,
        e.description,
        e.starts_at AS "startsAt",
        e.tickets_sold AS "ticketsSold",
        v.id AS "venueId",
        v.name AS "venueName",
        v.address AS "venueAddress",
        v.city AS "venueCity",
        v.capacity AS "venueCapacity",
        c.id AS "categoryId",
        c.name AS "categoryName"
      FROM events e
      JOIN venues v ON v.id = e.venue_id
      JOIN categories c ON c.id = e.category_id
      WHERE e.id = $1
    `,
    [eventId]
  );

  const event = eventResult.rows[0];
  if (!event) {
    throw new AppError(404, "NOT_FOUND", "Event not found");
  }

  const ticketTypesResult = await databasePool.query(
    `
      SELECT
        id,
        event_id AS "eventId",
        name,
        price_cents AS "priceCents",
        total_quantity AS "totalQuantity",
        remaining_quantity AS "remainingQuantity"
      FROM ticket_types
      WHERE event_id = $1
      ORDER BY price_cents ASC
    `,
    [eventId]
  );

  return { ...event, ticketTypes: ticketTypesResult.rows };
}

async function requireVenueAndCategory(venueId: number, categoryId: number) {
  const venueResult = await databasePool.query("SELECT id FROM venues WHERE id = $1", [venueId]);
  if ((venueResult.rowCount ?? 0) === 0) throw new AppError(404, "NOT_FOUND", "Venue not found");

  const categoryResult = await databasePool.query("SELECT id FROM categories WHERE id = $1", [categoryId]);
  if ((categoryResult.rowCount ?? 0) === 0) throw new AppError(404, "NOT_FOUND", "Category not found");
}

export async function createEvent(input: {
  title: string;
  description: string;
  startsAt: string;
  venueId: number;
  categoryId: number;
}) {
  await requireVenueAndCategory(input.venueId, input.categoryId);

  const result = await databasePool.query(
    `
      INSERT INTO events (title, description, starts_at, venue_id, category_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, title, description, starts_at AS "startsAt", venue_id AS "venueId", category_id AS "categoryId"
    `,
    [input.title.trim(), input.description.trim(), input.startsAt, input.venueId, input.categoryId]
  );
  return result.rows[0];
}

export async function updateEvent(
  eventId: string,
  input: { title?: string; description?: string; startsAt?: string; venueId?: number; categoryId?: number }
) {
  const current = await databasePool.query(
    "SELECT id, venue_id, category_id FROM events WHERE id = $1",
    [eventId]
  );
  const existing = current.rows[0];
  if (!existing) throw new AppError(404, "NOT_FOUND", "Event not found");

  const venueId = input.venueId ?? existing.venue_id;
  const categoryId = input.categoryId ?? existing.category_id;
  await requireVenueAndCategory(venueId, categoryId);

  const result = await databasePool.query(
    `
      UPDATE events
      SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        starts_at = COALESCE($3, starts_at),
        venue_id = COALESCE($4, venue_id),
        category_id = COALESCE($5, category_id)
      WHERE id = $6
      RETURNING id, title, description, starts_at AS "startsAt", venue_id AS "venueId", category_id AS "categoryId"
    `,
    [
      input.title?.trim() ?? null,
      input.description?.trim() ?? null,
      input.startsAt ?? null,
      input.venueId ?? null,
      input.categoryId ?? null,
      eventId
    ]
  );
  return result.rows[0];
}

export async function deleteEvent(eventId: string): Promise<{ deletedEventId: string }> {
  try {
    const result = await databasePool.query("DELETE FROM events WHERE id = $1 RETURNING id", [eventId]);
    if ((result.rowCount ?? 0) === 0) throw new AppError(404, "NOT_FOUND", "Event not found");
    return { deletedEventId: eventId };
  } catch (error: any) {
    if (error?.code === "23503") {
      throw new AppError(409, "CONFLICT", "Event is in use");
    }
    throw error;
  }
}
