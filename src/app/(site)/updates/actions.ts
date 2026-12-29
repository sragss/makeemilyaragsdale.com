"use server";

import { getDb } from "@/db";
import { travelPlans } from "@/db/schema";
import { travelPlan } from "@/lib/travel-plan";

export async function shareTrip(input: unknown) {
  if (process.env.TRAVEL_PLANS_ENABLED !== "true") return "closed";
  const data = travelPlan.safeParse(input);
  if (!data.success) return "invalid";
  try {
    await getDb().insert(travelPlans).values(data.data).onConflictDoNothing();
    return "saved";
  } catch {
    return "error";
  }
}
