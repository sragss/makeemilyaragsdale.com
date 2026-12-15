import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export type ExactPair = { older: string; newer: string; revision: string };
export type ArchivedReply = { older: string; names: string; revision: string };
export type Reconciliation = {
  enabled: boolean;
  pairs: ExactPair[];
  archived: ArchivedReply[];
};

export async function getReconciliation(): Promise<Reconciliation> {
  const db = getDb();
  const disabled = { enabled: false, pairs: [], archived: [] };
  // A release can be previewed before the optional history schema is installed.
  const ready = await db.execute(sql`
    select 1 from pg_namespace n
    join pg_class c on c.relnamespace = n.oid and c.relname = 'rsvp_candidates'
    join pg_class m on m.relnamespace = n.oid and m.relname = 'rsvp_merges'
    where n.nspname = 'wedding_history' and has_schema_privilege(n.oid, 'USAGE')
      and has_table_privilege(c.oid, 'SELECT')
      and has_table_privilege(m.oid, 'SELECT') and has_table_privilege(m.oid, 'INSERT')
      and has_table_privilege(m.oid, 'UPDATE')
      and (select count(distinct p.proname) from pg_proc p
           where p.pronamespace = n.oid and p.proname in ('archive_rsvp','restore_rsvp')
             and has_function_privilege(p.oid, 'EXECUTE')) = 2
  `);
  if (!ready.rows.length) return disabled;
  const [pairs, archived] = await db.batch([
    db.execute(sql`select older_id as older, newer_id as newer, revision
      from wedding_history.rsvp_candidates order by older_date`),
    db.execute(sql`
      select m.archived_id as older,
        md5(extract(epoch from m.archived_at)::text) as revision,
        string_agg(g.name, ' & ' order by g.is_primary desc, g.id) as names
      from wedding_history.rsvp_merges m
      join invites i on i.id = m.archived_id and i.deleted
      join guests g on g.invite_id = m.archived_id
      where m.restored_at is null
      group by m.archived_id, m.archived_at order by m.archived_at desc
    `),
  ]);
  return { enabled: true, pairs: pairs.rows as ExactPair[], archived: archived.rows as ArchivedReply[] };
}
