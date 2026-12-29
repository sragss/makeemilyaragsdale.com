// Read-only. Run with pnpm exec dotenv -e .env.local -- tsx scripts/guest-outreach.ts
import { getDb } from "../src/db";
import { sql } from "drizzle-orm";
import { guestNameKey, isCombinedName } from "../src/lib/guest-name";
import { writeFileSync } from "node:fs";
import {
  expandHousehold,
  samePersonName,
  possiblePersonMatch,
} from "../src/lib/guest-matching";
import { z } from "zod";

async function review() {
  const db = getDb();
  const { rows } = await db.execute<{
    id: string;
    name: string;
    attending: boolean;
  }>(sql`
    select g.invite_id as id, g.name, (g.attending_friday or g.attending_saturday) as attending
    from guests g join invites i on i.id=g.invite_id where not i.deleted order by g.name`);
  const contacts = await db.query.addressSubmissions.findMany({
    columns: { name: true, email: true, phone: true, status: true },
  });
  const attending = rows.filter((g) => g.attending);
  const parties = new Map<string, typeof attending>();
  for (const g of attending)
    parties.set(g.id, [...(parties.get(g.id) ?? []), g]);
  const seen = new Set<string>();
  const report = [
    "Review,Attending guests,Matched guest,Email candidate,Phone on file",
  ];
  const cell = (s: string) =>
    '"' + s.replace(/^([=+@\-\t\r])/, "'$1").replaceAll('"', '""') + '"';
  const reviewOnly = [
    "Attending guests,Possible mailing label,Status,Email on file,Phone on file",
  ];
  let covered = 0;
  let combined = 0;
  for (const party of parties.values()) {
    const names = party.map((g) => g.name).join(" & ");
    let found = false;
    for (const g of party) {
      const match = (r: { name: string }) =>
        guestNameKey(r.name) === guestNameKey(g.name);
      const matches = contacts.filter(match);
      if (
        matches.length !== 1 ||
        rows.filter(match).length !== 1 ||
        isCombinedName(g.name)
      )
        continue;
      const c = matches[0];
      const email = c.email.trim().toLowerCase();
      if (
        ["no", "likely_no"].includes(c.status) ||
        !z.email().safeParse(email).success ||
        contacts.filter((r) => r.email.trim().toLowerCase() === email)
          .length !== 1 ||
        seen.has(email)
      )
        continue;
      seen.add(email);
      found = true;
      report.push(
        ["Verify", names, g.name, email, c.phone].map(cell).join(","),
      );
    }
    if (!found && party.length > 1) {
      const people = party.flatMap((g) => expandHousehold(g.name));
      const candidates = contacts.filter((c) => {
        const members = expandHousehold(c.name);
        return (
          members.length === party.length &&
          members.every(
            (m) =>
              people.filter((p) => samePersonName(m, p)).length === 1 &&
              rows
                .flatMap((g) => expandHousehold(g.name))
                .filter((p) => samePersonName(m, p)).length === 1,
          ) &&
          people.every((p) => members.some((m) => samePersonName(m, p)))
        );
      });
      if (candidates.length === 1) {
        const c = candidates[0];
        const email = c.email.trim().toLowerCase();
        if (
          !["no", "likely_no"].includes(c.status) &&
          z.email().safeParse(email).success &&
          contacts.filter((r) => r.email.trim().toLowerCase() === email)
            .length === 1 &&
          !seen.has(email)
        ) {
          seen.add(email);
          combined++;
          found = true;
          report.push(
            ["Verify household", names, c.name, email, c.phone]
              .map(cell)
              .join(","),
          );
        }
      }
    }
    if (found) covered++;
    else {
      report.push(["Needs contact", names, "", "", ""].map(cell).join(","));
      const people = party.flatMap((g) => expandHousehold(g.name));
      for (const c of contacts) {
        if (
          expandHousehold(c.name).some((m) =>
            people.some((p) => possiblePersonMatch(m, p)),
          )
        ) {
          reviewOnly.push(
            [names, c.name, c.status, c.email, c.phone].map(cell).join(","),
          );
        }
      }
    }
  }
  writeFileSync(
    "exports/possible-labels-review-only.csv",
    reviewOnly.join("\r\n"),
    { mode: 0o600 },
  );
  writeFileSync("exports/guest-outreach-review.csv", report.join("\r\n"), {
    mode: 0o600,
  });
  console.log({
    attending: attending.length,
    parties: parties.size,
    covered,
    combined,
    emails: seen.size,
    missing: parties.size - covered,
  });
}
review().catch((e) => {
  console.error(
    "Contact review failed",
    e.name,
    e.cause?.code,
    e.stack
      ?.split("\n")
      .find((line: string) => line.includes("guest-outreach.ts")),
  );
  process.exitCode = 1;
});
