import { z } from "zod";

export const updateProfileBodySchema = z
  .object({
    fullName: z.string().min(2).max(120).optional(),
    email: z.string().email().max(254).optional(),
    password: z.string().min(8).max(128).optional()
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field must be provided"
  });
