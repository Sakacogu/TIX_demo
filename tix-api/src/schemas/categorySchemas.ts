import { z } from "zod";

export const createCategoryBodySchema = z.object({
  name: z.string().min(2).max(100)
});

export const updateCategoryBodySchema = z
  .object({
    name: z.string().min(2).max(100).optional()
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field must be provided"
  });
