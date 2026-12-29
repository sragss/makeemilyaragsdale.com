import { z } from "zod";

export const travelPlan = z
  .object({
    id: z.uuid(),
    name: z.string().trim().min(1).max(140),
    email: z.string().trim().max(254).pipe(z.email()),
    arrival: z.string().trim().max(180),
    departure: z.string().trim().max(180),
    hotel: z.string().trim().max(140),
    introductions: z.boolean(),
  })
  .refine((p) => p.arrival || p.departure || p.hotel);
