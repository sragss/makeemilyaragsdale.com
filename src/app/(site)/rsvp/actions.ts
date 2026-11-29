"use server";

import { z } from "zod";
import { EMAIL_REGEX } from "@/lib/constants";
import { createRsvpGroup } from "@/lib/rsvp-store";

const rsvpSchema = z.object({
  submissionId: z.uuidv4(),
  guests: z.array(z.object({
    name: z.string().trim().min(1).max(300),
    attendingFriday: z.boolean(),
    attendingSaturday: z.boolean(),
    email: z.string().trim().max(320).refine((value) => !value || EMAIL_REGEX.test(value)),
    phone: z.string().trim().max(100),
    mainCoursePreference: z.string().trim().max(100),
    dietaryRestrictions: z.string().trim().max(2000),
  }).refine((guest) =>
    !(guest.attendingFriday || guest.attendingSaturday) || Boolean(guest.mainCoursePreference)
  )).min(1).max(100),
  hotelWillBook: z.boolean().optional(),
});

export async function submitRsvp(input: z.infer<typeof rsvpSchema>) {
  const { submissionId, guests, hotelWillBook } = rsvpSchema.parse(input);
  const inviteId = await createRsvpGroup({
    id: submissionId,
    source: "RSVP",
    guestRows: guests.map((guest) => ({
      ...guest,
      email: guest.email || null,
      phone: guest.phone || null,
      mainCoursePreference: guest.mainCoursePreference || null,
      dietaryRestrictions: guest.dietaryRestrictions || null,
    })),
    hotel: guests.some((guest) => guest.attendingFriday || guest.attendingSaturday) &&
      hotelWillBook !== undefined
      ? { willBook: hotelWillBook }
      : undefined,
  });
  return { success: true, inviteId };
}
