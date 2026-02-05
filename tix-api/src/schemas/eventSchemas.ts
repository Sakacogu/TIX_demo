import { z } from "zod";

export const eventListQuerySchema = z.object({
  categoryId: z.string().regex(/^\d+$/).optional(),
  venueId: z.string().regex(/^\d+$/).optional(),
  city: z.string().min(2).max(100).optional(),
  fromDate: z.string().datetime({ offset: true }).optional(),
  toDate: z.string().datetime({ offset: true }).optional(),
  sortBy: z.enum(["date", "price", "popularity"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  offset: z.string().regex(/^\d+$/).optional()
}).refine((data) => {
  if (!data.fromDate || !data.toDate) return true;
  return new Date(data.fromDate).getTime() <= new Date(data.toDate).getTime();
}, { message: "fromDate must be before or equal to toDate" });

export const createEventBodySchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  startsAt: z.string().datetime({ offset: true }),
  venueId: z.coerce.number().int().positive(),
  categoryId: z.coerce.number().int().positive()
});

export const updateEventBodySchema = z
  .object({
    title: z.string().min(2).max(120).optional(),
    description: z.string().min(10).max(2000).optional(),
    startsAt: z.string().datetime({ offset: true }).optional(),
    venueId: z.coerce.number().int().positive().optional(),
    categoryId: z.coerce.number().int().positive().optional()
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field must be provided"
  });

export type EventListQuery = z.infer<typeof eventListQuerySchema>;
