import { databasePool } from "../db/pool.js";
import { AppError } from "../utils/errors.js";

export type Venue = {
  id: number;
  name: string;
  address: string;
  city: string;
  capacity: number;
};

export async function listVenues(): Promise<Venue[]> {
  const result = await databasePool.query<Venue>(
    "SELECT id, name, address, city, capacity FROM venues ORDER BY city ASC, name ASC"
  );
  return result.rows;
}

export async function getVenueWithUpcomingEvents(venueId: number) {
  const venueResult = await databasePool.query<Venue>(
    "SELECT id, name, address, city, capacity FROM venues WHERE id = $1",
    [venueId]
  );
  const venue = venueResult.rows[0];
  if (!venue) {
    throw new AppError(404, "NOT_FOUND", "Venue not found");
  }

  const eventsResult = await databasePool.query(
    `
      SELECT
        e.id,
        e.title,
        e.description,
        e.starts_at AS "startsAt",
        e.tickets_sold AS "ticketsSold",
        c.id AS "categoryId",
        c.name AS "categoryName",
        COALESCE(MIN(tt.price_cents), 0) AS "minPriceCents"
      FROM events e
      JOIN categories c ON c.id = e.category_id
      LEFT JOIN ticket_types tt ON tt.event_id = e.id
      WHERE e.venue_id = $1 AND e.starts_at > now()
      GROUP BY e.id, c.id, c.name
      ORDER BY e.starts_at ASC
    `,
    [venueId]
  );

  return {
    venue,
    upcomingEvents: eventsResult.rows
  };
}

export async function getVenueById(venueId: number): Promise<Venue> {
  const venueResult = await databasePool.query<Venue>(
    "SELECT id, name, address, city, capacity FROM venues WHERE id = $1",
    [venueId]
  );
  const venue = venueResult.rows[0];
  if (!venue) throw new AppError(404, "NOT_FOUND", "Venue not found");
  return venue;
}

export async function createVenue(input: { name: string; address: string; city: string; capacity: number }): Promise<Venue> {
  const result = await databasePool.query<Venue>(
    `
      INSERT INTO venues (name, address, city, capacity)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, address, city, capacity
    `,
    [input.name.trim(), input.address.trim(), input.city.trim(), input.capacity]
  );
  return result.rows[0];
}

export async function updateVenue(
  venueId: number,
  input: { name?: string; address?: string; city?: string; capacity?: number }
): Promise<Venue> {
  await getVenueById(venueId);

  const result = await databasePool.query<Venue>(
    `
      UPDATE venues
      SET
        name = COALESCE($1, name),
        address = COALESCE($2, address),
        city = COALESCE($3, city),
        capacity = COALESCE($4, capacity)
      WHERE id = $5
      RETURNING id, name, address, city, capacity
    `,
    [
      input.name?.trim() ?? null,
      input.address?.trim() ?? null,
      input.city?.trim() ?? null,
      input.capacity ?? null,
      venueId
    ]
  );
  return result.rows[0];
}

export async function deleteVenue(venueId: number): Promise<{ deletedVenueId: number }> {
  try {
    const result = await databasePool.query("DELETE FROM venues WHERE id = $1 RETURNING id", [venueId]);
    if ((result.rowCount ?? 0) === 0) throw new AppError(404, "NOT_FOUND", "Venue not found");
    return { deletedVenueId: venueId };
  } catch (error: any) {
    if (error?.code === "23503") {
      throw new AppError(409, "CONFLICT", "Venue is in use");
    }
    throw error;
  }
}
