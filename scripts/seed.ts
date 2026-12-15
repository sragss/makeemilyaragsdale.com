import { neon } from "@neondatabase/serverless";

// Only seed an empty database. A transaction lock serializes concurrent runs
// and a single statement creates complete groups or writes nothing.
async function seed() {
  const sql = neon(process.env.DATABASE_URL!);
  const [, added] = await sql.transaction([
    sql`LOCK TABLE invites, guests, hotel_bookings, invite_events, address_submissions, follow_ups
        IN SHARE ROW EXCLUSIVE MODE NOWAIT`,
    sql`
      WITH examples(code, names) AS (
        VALUES ('SEED-couple', ARRAY['Sam Ragsdale', 'Emily Devery']),
               ('SEED-friends', ARRAY['John Smith', 'Jane Smith']),
               ('SEED-solo', ARRAY['Alex Jones'])
      ), created AS (
        INSERT INTO invites (code, max_guests, notes)
        SELECT code, cardinality(names), 'Test RSVP' FROM examples
        WHERE NOT EXISTS (SELECT FROM invites)
          AND NOT EXISTS (SELECT FROM guests)
          AND NOT EXISTS (SELECT FROM hotel_bookings)
          AND NOT EXISTS (SELECT FROM invite_events)
          AND NOT EXISTS (SELECT FROM address_submissions)
          AND NOT EXISTS (SELECT FROM follow_ups)
        RETURNING id, code
      )
      INSERT INTO guests (invite_id, name, is_primary)
      SELECT created.id, member.name, member.position = 1
      FROM created JOIN examples USING (code)
      CROSS JOIN LATERAL unnest(examples.names) WITH ORDINALITY AS member(name, position)
      RETURNING id
    `,
  ]);
  console.log(added.length ? "Seeded three test RSVPs." : "Skipped seeding because wedding records already exist.");
}

seed().catch(() => {
  console.error("Could not seed the database. Check the connection and schema.");
  process.exitCode = 1;
});
