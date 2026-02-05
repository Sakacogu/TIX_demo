import bcrypt from "bcryptjs";
import jwt, { type Secret, type SignOptions } from "jsonwebtoken";
import { databasePool } from "../db/pool.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

type UserRow = {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  created_at: string;
};

export async function registerUser(input: { fullName: string; email: string; password: string }) {
  const normalizedEmail = input.email.toLowerCase().trim();

  const existingUserResult = await databasePool.query<{ id: string }>(
    "SELECT id FROM users WHERE email = $1",
    [normalizedEmail]
  );
  if ((existingUserResult.rowCount ?? 0) > 0) {
    throw new AppError(409, "CONFLICT", "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);

  const createdUserResult = await databasePool.query<UserRow>(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, email, created_at, password_hash`,
    [input.fullName.trim(), normalizedEmail, passwordHash]
  );

  const createdUser = createdUserResult.rows[0];
  return {
    id: createdUser.id,
    fullName: createdUser.full_name,
    email: createdUser.email,
    createdAt: createdUser.created_at
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const normalizedEmail = input.email.toLowerCase().trim();

  const userResult = await databasePool.query<UserRow>(
    "SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = $1",
    [normalizedEmail]
  );
  const user = userResult.rows[0];
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid credentials");
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password_hash);
  if (!passwordMatches) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid credentials");
  }

  const jwtSecret: Secret = env.JWT_SECRET as Secret;
  const jwtOptions: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  const token = jwt.sign({ userId: user.id }, jwtSecret, jwtOptions);
  
  return {
    token,
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      createdAt: user.created_at
    }
  };
}
