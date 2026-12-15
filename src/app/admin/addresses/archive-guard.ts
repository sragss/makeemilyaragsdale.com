import "server-only";
import { sql } from "drizzle-orm";

// Check the actual BEFORE DELETE row trigger installed by rsvp-safeguards.sql.
// The action repeats the check in DELETE itself, even for a stale admin page.
export const addressArchiveEnabled = sql<boolean>`exists (
  select 1
  from pg_catalog.pg_trigger t
  join pg_catalog.pg_proc p on p.oid = t.tgfoid
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where t.tgrelid = 'public.address_submissions'::regclass
    and t.tgname = 'preserve_removed_address'
    and n.nspname = 'wedding_history' and p.proname = 'record_removal'
    and t.tgtype = 11 and t.tgqual is null
    and t.tgenabled in ('O', 'A')
    and current_setting('session_replication_role') <> 'replica'
)`;
