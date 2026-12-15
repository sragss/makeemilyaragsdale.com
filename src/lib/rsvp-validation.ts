import { z } from "zod";
import { EMAIL_REGEX, MAIN_COURSES } from "./constants";
import { guestNameKey, isCombinedName } from "./guest-name";

const guest = z.object({
  name: z.string().trim().min(1, "Enter each guest’s name.").max(300)
    .refine((name) => !isCombinedName(name), "Enter each person separately using Add another guest.")
    .transform((name) => name.normalize("NFC").replace(/\s+/gu, " ")),
  attendingFriday: z.boolean(),
  attendingSaturday: z.boolean(),
  email: z.string().trim().max(320).refine((value) => !value || EMAIL_REGEX.test(value),
    "Check the email address and try again."),
  phone: z.string().trim().max(100),
  mainCoursePreference: z.string().trim().max(100),
  dietaryRestrictions: z.string().trim().max(2000, "Keep dietary notes under 2,000 characters."),
});

export const rsvpSchema = z.object({
  submissionId: z.uuidv4(),
  guests: z.array(guest).min(1, "Enter at least one guest.").max(100),
  hotelWillBook: z.boolean().optional(),
}).superRefine((data, ctx) => {
  const seen = new Set<string>();
  let attending = false;
  for (const [index, person] of data.guests.entries()) {
    const name = guestNameKey(person.name);
    if (seen.has(name)) {
      ctx.addIssue({ code: "custom", path: ["guests", index, "name"],
        message: "Each guest needs a distinct name. Add a middle name or suffix if needed." });
    }
    seen.add(name);
    if (!person.attendingFriday && !person.attendingSaturday) continue;
    attending = true;
    if (person.attendingSaturday && !MAIN_COURSES.some((course) => person.mainCoursePreference === course)) {
      ctx.addIssue({ code: "custom", path: ["guests", index, "mainCoursePreference"],
        message: "Choose a main course for each Saturday guest." });
    }
  }
  if (attending && data.hotelWillBook === undefined) {
    ctx.addIssue({ code: "custom", path: ["hotelWillBook"],
      message: "Please choose whether you plan to stay at the Belmond." });
  }
});

export type RsvpSubmission = z.input<typeof rsvpSchema>;
