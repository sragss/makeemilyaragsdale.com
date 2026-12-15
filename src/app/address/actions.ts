"use server";

import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { addressSubmissions as addresses } from "@/db/schema";
import { validateAddress, type AddressSubmissionInput } from "./validation";

export type { AddressSubmissionInput } from "./validation";

export async function submitAddressEntry(input: AddressSubmissionInput) {
  const result = validateAddress(input);
  if (!result.success) return result;
  const data = result.data;

  // A second statement sees the first submitter's commit after the lock is released.
  // Match the whole submission, including the apartment, so a retry cannot erase
  // a correction or overwrite another household's delivery or follow-up status.
  try {
    const db = getDb();
    await db.batch([
      db.execute(sql`select pg_advisory_xact_lock(hashtext('address'), hashtext(lower(${data.email})))`),
      db.execute(sql`
        insert into ${addresses}
          (name, email, phone, address_line_1, address_line_2, city, region, postal_code, country)
        select ${data.name}, ${data.email}, ${data.phone},
          ${data.addressLine1}, ${data.addressLine2 || null},
          ${data.city}, ${data.region}, ${data.postalCode}, ${data.country}
        where not exists (
          select 1 from ${addresses}
          where lower(trim(email)) = lower(${data.email})
            and lower(trim(name)) = lower(${data.name})
            and regexp_replace(phone, '[() .-]', '', 'g') =
                regexp_replace(${data.phone}, '[() .-]', '', 'g')
            and lower(trim(address_line_1)) = lower(${data.addressLine1})
            and lower(trim(coalesce(address_line_2, ''))) = lower(${data.addressLine2})
            and lower(trim(city)) = lower(${data.city})
            and lower(trim(region)) = lower(${data.region})
            and lower(trim(postal_code)) = lower(${data.postalCode})
            and lower(trim(country)) = lower(${data.country})
        )
      `),
    ]);
  } catch {
    // Drizzle errors can contain the full submitted address and contact details.
    console.error("Failed to save an address submission.");
    return { success: false as const, errors: {} };
  }
  return { success: true as const };
}
