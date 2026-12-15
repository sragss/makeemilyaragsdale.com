/** Conservative identity key for comparisons. Preserve spelling, suffixes and accents. */
export function guestNameKey(name: string) {
  return name.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}

export function isCombinedName(name: string) {
  return /&|\band\b/iu.test(name);
}
