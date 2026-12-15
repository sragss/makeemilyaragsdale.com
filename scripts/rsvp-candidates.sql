-- Included by the read-only preview and the migration so both use the same test.
\if :{?install_rsvp_view}
CREATE OR REPLACE VIEW wedding_history.rsvp_candidates AS
\endif
-- IDs, timestamps and internal codes identify submissions, not their answers.
-- Compare all other stored fields, including admin notes, booking amounts,
-- primary guest flags, dietary notes and any future answer columns.
WITH replies AS (
  SELECT i.id, i.created_at,
    to_jsonb(i) - ARRAY['id','code','created_at'] AS party,
    (SELECT jsonb_agg(person ORDER BY person)
     FROM (SELECT to_jsonb(g) - ARRAY['id','invite_id','created_at','updated_at'] AS person
           FROM public.guests g WHERE g.invite_id = i.id) people) AS members,
    (SELECT to_jsonb(h) - ARRAY['id','invite_id','created_at']
     FROM public.hotel_bookings h WHERE h.invite_id = i.id) AS booking
  FROM public.invites i
  WHERE NOT i.deleted
), candidates AS (
  SELECT a.id AS older_id, b.id AS newer_id, a.created_at AS older_date,
         b.created_at AS newer_date, jsonb_array_length(a.members) AS people,
         md5(jsonb_build_array(a.id,b.id,a.created_at,b.created_at,a.party,a.members,a.booking)::text) AS revision
  FROM replies a JOIN replies b ON (a.created_at,a.id) < (b.created_at,b.id)
    AND a.party = b.party AND a.members = b.members
    AND a.booking IS NOT DISTINCT FROM b.booking
  WHERE NOT EXISTS (SELECT FROM public.invite_events WHERE invite_id = a.id)
)
SELECT * FROM candidates ORDER BY older_date;
