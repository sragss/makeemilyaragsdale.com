"use server";

import { createRsvpGroup, SubmissionConflictError } from "@/lib/rsvp-store";
import { rsvpSchema, type RsvpSubmission } from "@/lib/rsvp-validation";

export async function submitRsvp(input: RsvpSubmission) {
  const result = rsvpSchema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    return {
      success: false as const,
      error: issue.code === "custom" || issue.code === "too_small"
        ? issue.message
        : "Check the guest details and try again.",
    };
  }
  const { submissionId, guests, hotelWillBook } = result.data;
  const attending = guests.some((g) => g.attendingFriday || g.attendingSaturday);
  try {
    const inviteId = await createRsvpGroup({
      id: submissionId,
      source: "RSVP",
      guestRows: guests.map((guest) => {
        const coming = guest.attendingFriday || guest.attendingSaturday;
        return {
          ...guest,
          email: guest.email || null,
          phone: guest.phone || null,
          mainCoursePreference: guest.attendingSaturday ? guest.mainCoursePreference : null,
          dietaryRestrictions: coming ? guest.dietaryRestrictions || null : null,
        };
      }),
      hotel: attending ? { willBook: hotelWillBook } : undefined,
    });
    return { success: true as const, inviteId };
  } catch (error) {
    if (error instanceof SubmissionConflictError) {
      return { success: false as const, error: "We may already have this reply. Please contact Sam or Emily to confirm or change it." };
    }
    // Database errors may contain names, meals and allergy information.
    console.error("Could not confirm RSVP submission.");
    return { success: false as const, error: "We couldn’t confirm your RSVP. Your details are still here. Please try again." };
  }
}
