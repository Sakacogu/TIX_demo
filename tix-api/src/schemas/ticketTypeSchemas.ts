import { z } from "zod";

export const createTicketTypeBodySchema = z
  .object({
    eventId: z.string().uuid(),
    name: z.string().min(2).max(120),
    priceCents: z.coerce.number().int().min(0),
    totalQuantity: z.coerce.number().int().min(0),
    remainingQuantity: z.coerce.number().int().min(0).optional()
  })
  .refine((body) => {
    const remaining = body.remainingQuantity ?? body.totalQuantity;
    return remaining <= body.totalQuantity;
  }, { message: "remainingQuantity must be less than or equal to totalQuantity" });

export const updateTicketTypeBodySchema = z
  .object({
    name: z.string().min(2).max(120).optional(),
    priceCents: z.coerce.number().int().min(0).optional(),
    totalQuantity: z.coerce.number().int().min(0).optional(),
    remainingQuantity: z.coerce.number().int().min(0).optional()
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field must be provided"
  });
