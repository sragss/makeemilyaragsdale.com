import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { isAdminAuthenticated } from "@/lib/admin-session";
import { getDb } from "@/db";
import { weekendClicks as clicks, weekendRecipients as recipients } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function Communications() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const db = getDb();
  const [people, recent] = await Promise.all([
    db.select({
      email: recipients.email, household: recipients.household,
      count: sql<number>`count(*) filter (where not ${clicks.automated})::int`,
      whatsapp: sql<boolean>`bool_or(${clicks.target}='whatsapp' and not ${clicks.automated})`,
      links: sql<string>`string_agg(distinct ${clicks.target}, ', ') filter (where not ${clicks.automated})`,
    }).from(recipients).leftJoin(clicks, eq(clicks.token, recipients.token))
      .groupBy(recipients.token).orderBy(recipients.household),
    db.select({email: recipients.email, event: clicks}).from(clicks)
      .leftJoin(recipients, eq(clicks.token, recipients.token))
      .orderBy(desc(clicks.clickedAt)).limit(200),
  ]);
  const active = people.filter(p => p.count > 0);
  const missing = people.filter(p => !p.count);
  const households = new Set(people.map(p => p.household));
  for (const p of active) households.delete(p.household);
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-6">
      <Link href="/admin" className="underline">Admin</Link>
      <h1 className="font-serif text-4xl">Communications</h1>
      <p>Weekend email · Prepared recipients, including unsent drafts. A click identifies the link used. Forwarding and automated checks can affect counts. WhatsApp membership is separate.</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[[people.length,"Recipients"], [active.length,"Clicked"], [people.filter(p => p.whatsapp).length,"WhatsApp clicks by recipient"], [households.size,"Households without clicks"]].map(([value,label]) =>
          <div key={label} className="rounded-lg border p-4"><strong className="block text-3xl">{value}</strong>{label}</div>)}
      </div>
      <details open>
        <summary className="cursor-pointer font-medium">Recipient activity · likely scans excluded</summary>
        <div className="max-h-96 overflow-auto">
          {[...missing,...active].map(p => <div key={p.email} className="grid gap-1 border-b py-3 sm:grid-cols-2">
            <div>{p.household}<div className="text-sm wrap-anywhere">{p.email}</div></div>
            <div>{p.count ? p.count + " clicks · " + p.links : "No clicks recorded"}</div>
          </div>)}
        </div>
      </details>
      <h2 className="text-xl">Latest 200 requests · Eastern time</h2>
      {!recent.length && <p>No requests recorded yet.</p>}
      {recent.map(({email,event:e}) => <details key={e.id} className="border-b pb-2 wrap-anywhere">
        <summary className="cursor-pointer">
          {e.clickedAt.toLocaleString("en-US",{timeZone:"America/New_York"})} · {email ?? "Weekend guide"} · {e.target}
          {e.automated && " · Likely automated"}
        </summary>
        <p className="font-mono text-sm">{e.ip ?? "IP unavailable"} · {e.location || "Unknown location"}</p>
        <p className="text-sm">{e.agent}</p>
      </details>)}
    </main>
  );
}
