import { z } from "zod";
import { EMAIL_REGEX } from "@/lib/constants";

function line(limit: number) {
  return z.string()
    .trim()
    .max(limit, `Use ${limit} characters or fewer.`)
    .refine((value) => !value.includes("\0"), "Remove the invalid character.")
    .transform((value) => value.normalize("NFC").replace(/\s+/g, " "));
}

export function addressRequirements(country: string) {
  const key = country.trim().toLowerCase().replace(/[.\s]/g, "");
  const us = ["unitedstates", "unitedstatesofamerica", "us", "usa"].includes(key);
  const requiresRegion = us || ["canada", "ca", "mexico", "méxico", "mx"].includes(key);
  return { us, requiresRegion };
}

const addressSchema = z.object({
  name: line(200).refine((value) => /\p{L}/u.test(value), "Enter your name."),
  email: line(254).refine((value) => EMAIL_REGEX.test(value), "Enter a valid email address."),
  phone: line(50).refine((value) => {
    const number = value.replace(/\s*(?:ext\.?|x)\s*\d+$/i, "");
    return /^\+?[\d(). -]+$/.test(number) && /^\d{7,15}$/.test(number.replace(/\D/g, ""));
  }, "Enter a phone number with 7 to 15 digits."),
  addressLine1: line(200).refine(Boolean, "Enter your street address."),
  addressLine2: line(200).default(""),
  city: line(120).refine(Boolean, "Enter your city or town."),
  region: line(120).default(""),
  postalCode: line(32).default(""),
  country: line(120).refine(Boolean, "Enter your country."),
}).superRefine(({ country, region, postalCode }, context) => {
  const { us, requiresRegion } = addressRequirements(country);
  if (requiresRegion && !region) {
    context.addIssue({ code: "custom", path: ["region"], message: "Enter your state or province." });
  }
  if (us && !/^\d{5}(?:-?\d{4})?$/.test(postalCode)) {
    context.addIssue({ code: "custom", path: ["postalCode"], message: "Enter a 5- or 9-digit ZIP code." });
  } else if (requiresRegion && !postalCode) {
    context.addIssue({ code: "custom", path: ["postalCode"], message: "Enter your postal code." });
  }
});

export type AddressSubmissionInput = z.output<typeof addressSchema>;
export type AddressErrors = Partial<Record<keyof AddressSubmissionInput, string>>;

export function validateAddress(input: unknown) {
  const result = addressSchema.safeParse(input);
  if (result.success) return { success: true as const, data: result.data };

  const errors: AddressErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof AddressSubmissionInput;
    if (!field) continue;
    errors[field] ??= issue.code === "invalid_type" ? "Check this field." : issue.message;
  }
  return { success: false as const, errors };
}
