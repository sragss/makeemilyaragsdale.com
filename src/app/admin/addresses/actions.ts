"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-session";
import { getDb } from "@/db";
import { addressSubmissions } from "@/db/schema";
import { addressArchiveEnabled } from "./archive-guard";

export async function deleteAddressSubmission(id: string) {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: "Please sign in again to archive this address." };
  }
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) {
    return { success: false, error: "Invalid submission. Refresh the address list." };
  }

  const [removed] = await getDb()
    .delete(addressSubmissions)
    .where(and(eq(addressSubmissions.id, parsed.data), addressArchiveEnabled))
    .returning({ id: addressSubmissions.id });
  if (!removed) {
    return {
      success: false,
      error: "The address is already gone or archiving is unavailable. Refresh the list.",
    };
  }
  revalidatePath("/admin/addresses");
  revalidatePath("/admin");
  return { success: true };
}
