import type { addressSubmissions } from "@/db/schema";
import { guestNameKey } from "@/lib/guest-name";
import { addressRequirements } from "@/app/address/validation";

type Address = typeof addressSubmissions.$inferSelect;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  dateStyle: "medium",
});

function formatAddress(row: Address) {
  const cityLine = [row.city, [row.region, row.postalCode].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");
  return [row.addressLine1, row.addressLine2, cityLine, row.country]
    .filter((value) => value?.trim())
    .join("\n");
}

function missingFields(row: Address) {
  const fields = [];
  if (!row.name.trim()) fields.push("name");
  if (!row.email.trim()) fields.push("email");
  if (!row.phone.trim()) fields.push("phone");
  if (!row.addressLine1.trim()) fields.push("street");
  if (!row.city.trim()) fields.push("city");
  if (!row.country.trim()) fields.push("country");
  if (addressRequirements(row.country).requiresRegion) {
    if (!row.region.trim()) fields.push("state or province");
    if (!row.postalCode.trim()) fields.push("postal code");
  }
  return fields;
}

export function reviewAddresses(submissions: Address[]) {
  // Flag all matching records, including the oldest, without picking a winner.
  const counts = new Map<string, number>();
  const rows = submissions.map((row) => {
    const address = formatAddress(row);
    const phone = row.phone.replace(/\D/g, "");
    const keys = {
      name: guestNameKey(row.name),
      email: row.email.trim().toLowerCase(),
      phone: phone.length >= 7 ? phone : "",
      address: row.addressLine1.trim() && row.city.trim() ? guestNameKey(address) : "",
    };
    const signals = Object.entries(keys).filter(([, value]) => value);
    for (const [field, value] of signals) {
      const key = `${field}:${value}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      date: dateFormat.format(row.createdAt),
      address,
      missing: missingFields(row),
      signals,
    };
  });

  return rows.map(({ signals, ...row }) => ({
    ...row,
    repeated: signals
      .filter(([field, value]) => (counts.get(`${field}:${value}`) ?? 0) > 1)
      .map(([field]) => field),
  }));
}
