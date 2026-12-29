import { isAdminAuthenticated } from "@/lib/admin-session";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { travelPlans } from "@/db/schema";
import { desc } from "drizzle-orm";

export default async function TravelAdmin() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  if (process.env.TRAVEL_PLANS_ENABLED !== "true")
    return <p>Travel collection is closed.</p>;
  const rows = await getDb()
    .select()
    .from(travelPlans)
    .orderBy(desc(travelPlans.createdAt));
  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <h1 className="text-3xl">Private travel plans ({rows.length})</h1>
      <p>
        Newest first. Check for corrections and use the latest permission before
        introducing guests. Details are self-reported.
      </p>
      {rows.map((p) => (
        <article className="border-b py-5 wrap-anywhere" key={p.id}>
          <h2 className="font-bold">
            {p.name} · {p.email}
          </h2>
          <p>
            {p.createdAt.toLocaleString("en-US", {
              timeZone: "America/New_York",
            })}{" "}
            ET · {p.introductions ? "Email introduction OK" : "Keep private"}
          </p>
          <p>Arrival · {p.arrival || "—"}</p>
          <p>Departure · {p.departure || "—"}</p>
          <p>Stay · {p.hotel || "—"}</p>
        </article>
      ))}
    </main>
  );
}
