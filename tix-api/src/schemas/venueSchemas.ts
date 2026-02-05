import { z } from "zod";

export const createVenueBodySchema = z.object({
  name: z.string().min(2).max(120),
  address: z.string().min(4).max(200),
  city: z.string().min(2).max(120),
  capacity: z.coerce.number().int().positive()
});

export const updateVenueBodySchema = z
  .object({
    name: z.string().min(2).max(120).optional(),
    address: z.string().min(4).max(200).optional(),
    city: z.string().min(2).max(120).optional(),
    capacity: z.coerce.number().int().positive().optional()
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field must be provided"
  });
