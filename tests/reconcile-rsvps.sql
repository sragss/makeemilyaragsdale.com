-- Run with psql against a disposable local database after rsvp-safeguards.sql.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '2s';
DO $$
DECLARE
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  stale text;
  current_revision text;
  restore_revision text;
BEGIN
  IF inet_server_addr() IS NOT NULL AND inet_server_addr() NOT IN ('127.0.0.1', '::1') THEN
    RAISE EXCEPTION 'Use a disposable local database';
  END IF;
  INSERT INTO public.invites(id,code,created_at) VALUES
    (a, 'QA-' || a, '2026-01-01'), (b, 'QA-' || b, '2026-01-02');
  INSERT INTO public.guests(invite_id,name,attending_friday,attending_saturday,main_course_preference)
    VALUES (a,'Taylor Example',false,true,'Fish'), (b,'Taylor Example',false,true,'Fish');
  INSERT INTO public.hotel_bookings(invite_id,will_book) VALUES (a,false),(b,false);
  SELECT revision INTO STRICT stale FROM wedding_history.rsvp_candidates WHERE older_id=a AND newer_id=b;
  UPDATE public.guests SET dietary_restrictions='Nut allergy' WHERE invite_id=b;
  IF EXISTS (SELECT FROM wedding_history.archive_rsvp(a,b,NULL)) THEN
    RAISE EXCEPTION 'Archived different dietary answers';
  END IF;
  UPDATE public.guests SET dietary_restrictions='Nut allergy' WHERE invite_id=a;
  IF EXISTS (SELECT FROM wedding_history.archive_rsvp(a,b,stale)) THEN
    RAISE EXCEPTION 'Archived a stale review';
  END IF;
  SELECT revision INTO STRICT current_revision FROM wedding_history.rsvp_candidates WHERE older_id=a AND newer_id=b;
  IF NOT EXISTS (SELECT FROM wedding_history.archive_rsvp(a,b,current_revision)) THEN
    RAISE EXCEPTION 'Expected a successful archive';
  END IF;
  IF (SELECT count(*) FROM public.invites WHERE id IN (a,b) AND NOT deleted) <> 1
    OR NOT (SELECT deleted FROM public.invites WHERE id=a)
    OR (SELECT count(*) FROM public.guests WHERE invite_id IN (a,b)) <> 2
    OR (SELECT count(*) FROM public.hotel_bookings WHERE invite_id IN (a,b)) <> 2
    OR EXISTS (SELECT FROM wedding_history.archive_rsvp(a,b,current_revision)) THEN
    RAISE EXCEPTION 'Lost data or repeated an archive';
  END IF;
  SELECT md5(extract(epoch from archived_at)::text) INTO STRICT restore_revision
    FROM wedding_history.rsvp_merges WHERE archived_id=a;
  IF EXISTS (SELECT FROM wedding_history.restore_rsvp(a,'stale')) THEN
    RAISE EXCEPTION 'Accepted a stale restore';
  END IF;
  IF NOT EXISTS (SELECT FROM wedding_history.restore_rsvp(a,restore_revision)) THEN
    RAISE EXCEPTION 'Expected a successful restore';
  END IF;
  IF EXISTS (SELECT FROM public.invites WHERE id IN (a,b) AND deleted) THEN
    RAISE EXCEPTION 'Restore left an archived reply';
  END IF;
  INSERT INTO public.invite_events (invite_id,type) VALUES (a,'view');
  IF EXISTS (SELECT FROM wedding_history.archive_rsvp(a,b,NULL)) THEN
    RAISE EXCEPTION 'Archived a reply with activity';
  END IF;
END
$$;
ROLLBACK;
