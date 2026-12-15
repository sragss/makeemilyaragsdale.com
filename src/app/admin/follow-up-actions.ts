"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/db";
import { followUps } from "@/db/schema";

export async function addFollowUp(id: string, name: string, note: string) {
  await requireAdmin();
  const data = z.object({
    id: z.uuidv4(), name: z.string().trim().min(1).max(300), note: z.string().trim().max(2000),
  }).safeParse({ id, name, note });
  if (!data.success) return { error: data.error.issues[0].message };

  const db = getDb();
  await db.insert(followUps).values({ id, name: data.data.name, note: data.data.note || null })
    .onConflictDoNothing({ target: followUps.id });
  revalidatePath("/admin");
  return { success: true };
}

export async function setFollowUpResolved(id: string, resolved: boolean) {
  await requireAdmin();
  const db = getDb();
  const [row] = await db.update(followUps).set({ resolved: z.boolean().parse(resolved) })
    .where(eq(followUps.id, z.uuid().parse(id))).returning({ id: followUps.id });
  if (!row) return { error: "That follow-up is no longer available." };
  revalidatePath("/admin");
  return { success: true };
}
