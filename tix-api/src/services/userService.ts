import bcrypt from "bcryptjs";
import { databasePool } from "../db/pool.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";
import { cancelBookingInternal } from "./bookingService.js";

type UserRow = {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
};

export async function getCurrentUser(userId: string) {
  const result = await databasePool.query<UserRow>(
    "SELECT id, full_name, email, created_at FROM users WHERE id = $1",
    [userId]
  );
  const user = result.rows[0];
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");

  return { id: user.id, fullName: user.full_name, email: user.email, createdAt: user.created_at };
}

export async function updateCurrentUser(
  userId: string,
  updates: { fullName?: string; email?: string; password?: string }
) {
  const client = await databasePool.connect();
  try {
    await client.query("BEGIN");

    const currentUserResult = await client.query<UserRow>(
      "SELECT id, full_name, email, created_at FROM users WHERE id = $1",
      [userId]
    );
    const currentUser = currentUserResult.rows[0];
    if (!currentUser) throw new AppError(404, "NOT_FOUND", "User not found");

    if (updates.email) {
      const normalizedEmail = updates.email.toLowerCase().trim();
      const existingEmailResult = await client.query<{ id: string }>(
        "SELECT id FROM users WHERE email = $1 AND id <> $2",
        [normalizedEmail, userId]
      );
      if ((existingEmailResult.rowCount ?? 0) > 0) {
        throw new AppError(409, "CONFLICT", "Email is already in use");
      }
    }

    const fields: string[] = [];
    const values: Array<string> = [];
    let index = 1;

    if (updates.fullName) {
      fields.push(`full_name = $${index++}`);
      values.push(updates.fullName.trim());
    }

    if (updates.email) {
      fields.push(`email = $${index++}`);
      values.push(updates.email.toLowerCase().trim());
    }

    if (updates.password) {
      const newPasswordHash = await bcrypt.hash(updates.password, env.BCRYPT_SALT_ROUNDS);
      fields.push(`password_hash = $${index++}`);
      values.push(newPasswordHash);
    }

    if (fields.length === 0) {
      throw new AppError(400, "VALIDATION_ERROR", "No valid fields to update");
    }

    values.push(userId);

    const updateResult = await client.query<UserRow>(
      `UPDATE users SET ${fields.join(", ")} WHERE id = $${index} RETURNING id, full_name, email, created_at`,
      values
    );

    await client.query("COMMIT");

    const updatedUser = updateResult.rows[0];
    return {
      id: updatedUser.id,
      fullName: updatedUser.full_name,
      email: updatedUser.email,
      createdAt: updatedUser.created_at
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteAccountAndCancelFutureBookings(userId: string) {
  const client = await databasePool.connect();
  try {
    await client.query("BEGIN");

    const bookingIdsResult = await client.query<{ id: string }>(
      `
        SELECT b.id
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.user_id = $1
          AND b.status = 'CONFIRMED'
          AND e.starts_at > now()
      `,
      [userId]
    );

    for (const booking of bookingIdsResult.rows) {
      await cancelBookingInternal(client, userId, booking.id);
    }

    const deleteResult = await client.query<{ id: string }>(
      "DELETE FROM users WHERE id = $1 RETURNING id",
      [userId]
    );
    if ((deleteResult.rowCount ?? 0) == 0) {
      throw new AppError(404, "NOT_FOUND", "User not found");
    }

    await client.query("COMMIT");
    return { deletedUserId: userId, cancelledBookings: bookingIdsResult.rows.map((row) => row.id) };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
