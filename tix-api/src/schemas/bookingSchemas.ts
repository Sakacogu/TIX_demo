import { z } from "zod";

export const createBookingBodySchema = z.object({
  eventId: z.string().uuid(),
  paymentToken: z.string().min(1).max(200),
  items: z
    .array(
      z.object({
        ticketTypeId: z.string().uuid(),
        quantity: z.coerce.number().int().positive().max(1000)
      })
    )
    .min(1)
    .refine((items) => {
      const uniqueIds = new Set(items.map((item) => item.ticketTypeId));
      return uniqueIds.size === items.length;
    }, { message: "Duplicate ticketTypeId values are not allowed" })
});
