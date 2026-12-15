// Mailing labels can represent several people. These comparisons only inform
// the follow-up list. They never authorize a write or combine guest records.
const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv", "v"]);

export interface Person {
  first: string;
  last: string;
  middle?: string;
  suffix?: string;
}

function strip(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function splitLabels(raw: string): string[] {
  return raw
    .replace(/,\s*(jr\.?|sr\.?|ii|iii|iv|v)\b/gi, " $1")
    .split(/\s*(?:&|,|\band\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function splitHousehold(raw: string): string[] {
  return splitLabels(raw).map(strip).filter(Boolean);
}

// Carry a surname back to first-name-only members of the same mailing label.
// Never invent a surname for a single first name.
export function householdMembers(raw: string) {
  const parts = splitLabels(raw).flatMap((label) => {
    const words = strip(label).split(" ").filter(Boolean);
    if (!words.length) return [];
    const suffix = words.length > 1 && SUFFIXES.has(words.at(-1)!) ? words.pop() : undefined;
    return [{ label, words, suffix }];
  });
  const donor = parts.filter(({ words }) => words.length >= 2).at(-1);
  return parts.map(({ label, words, suffix }) => {
    const person: Person = {
      first: words[0],
      last: (words.length > 1 ? words.at(-1) : donor?.words.at(-1)) ?? "",
    };
    if (words.length > 2) person.middle = words.slice(1, -1).join(" ");
    if (suffix) person.suffix = suffix;
    return { label, person };
  });
}

export function expandHousehold(raw: string): Person[] {
  return householdMembers(raw).map(({ person }) => person);
}

// Allow a single typo in a surname only alongside a matching given name.
function nearSurname(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + Number(a.length >= b.length)) === b.slice(i + Number(b.length >= a.length));
}

const nicknames = [
  ["mike", "michael"], ["jim", "james"], ["drew", "andrew"],
  ["annie", "anne"], ["nick", "nicholas"], ["matt", "matthew"],
  ["bill", "william"], ["bob", "robert"], ["liz", "elizabeth"],
];

export function samePersonName(a: Person, b: Person): boolean {
  return Boolean(a.last) && a.first === b.first && a.last === b.last &&
    a.middle === b.middle && a.suffix === b.suffix;
}

export function personMatches(a: Person, b: Person): boolean {
  if (!a.last || a.last !== b.last || a.middle !== b.middle || a.suffix !== b.suffix) return false;
  return a.first === b.first || nicknames.some((pair) => pair.includes(a.first) && pair.includes(b.first));
}

/** Spelling guesses are a reason to check a label, never to remove it. */
export function possiblePersonMatch(a: Person, b: Person): boolean {
  if (!a.last || !b.last) return a.first === b.first;
  if (a.first === b.first) return nearSurname(a.last, b.last);
  if (a.last !== b.last) return false;
  return nicknames.some((pair) => pair.includes(a.first) && pair.includes(b.first)) ||
    (Math.min(a.first.length, b.first.length) >= 3 &&
      (a.first.startsWith(b.first) || b.first.startsWith(a.first)));
}

/** Reserve exact matches first, then use each remaining response at most once. */
export function unmatchedHouseholdMembers(householdName: string, guestPeople: Person[]): Person[] {
  const available = [...guestPeople];
  let remaining = expandHousehold(householdName);
  for (const matches of [samePersonName, personMatches]) {
    remaining = remaining.filter((member) => {
      const index = available.findIndex((guest) => matches(member, guest));
      if (index === -1) return true;
      available.splice(index, 1);
      return false;
    });
  }
  return remaining;
}

export function guestNamesToPeople(names: string[]): Person[] {
  return names.flatMap(expandHousehold);
}
