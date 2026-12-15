import { sql } from "drizzle-orm";

// The editor replaces all three records. Include direct SQL and admin API edits
// in the version even when the changed table has no updated_at column.
// Qualify the outer table explicitly: Drizzle drops column qualifiers in a
// single-table projection, which would bind "id" to each inner table instead.
export const rsvpRevision = sql<string>`md5(jsonb_build_array(
  (select to_jsonb(i) from invites i where i.id = invites.id),
  (select jsonb_agg(g order by g.id) from guests g where g.invite_id = invites.id),
  (select to_jsonb(h) from hotel_bookings h where h.invite_id = invites.id)
)::text)`;

// Checking the catalog works on both sides of the optional history migration.
export const splitHistoryAvailable = sql<boolean>`exists (
  select 1 from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'wedding_history' and c.relname = 'rsvp_splits'
    and c.relkind = 'r' and has_schema_privilege(n.oid, 'USAGE')
    and has_table_privilege(c.oid, 'INSERT')
)`;
