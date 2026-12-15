-- Apply once with psql -X -v ON_ERROR_STOP=1 -f scripts/rsvp-safeguards.sql
-- The application works before and after this migration.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE UNIQUE INDEX IF NOT EXISTS guests_one_primary
  ON public.guests (invite_id) WHERE is_primary;
CREATE INDEX IF NOT EXISTS guests_invite_idx ON public.guests (invite_id);
CREATE INDEX IF NOT EXISTS invite_events_invite_idx ON public.invite_events (invite_id);

-- Abort the entire migration if an existing row violates a constraint.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='public.invites'::regclass AND conname='invites_positive_capacity') THEN
    ALTER TABLE public.invites ADD CONSTRAINT invites_positive_capacity CHECK (max_guests > 0);
  END IF;
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='public.guests'::regclass AND conname='guests_name_present') THEN
    ALTER TABLE public.guests ADD CONSTRAINT guests_name_present CHECK (name ~ '[^[:space:]]');
  END IF;
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='public.address_submissions'::regclass AND conname='address_known_status') THEN
    ALTER TABLE public.address_submissions ADD CONSTRAINT address_known_status CHECK (status IN ('unknown', 'yes', 'likely_no', 'no'));
  END IF;
END
$$;

-- Keep recovery data separate from the public schema managed by Drizzle.
CREATE SCHEMA IF NOT EXISTS wedding_history;
REVOKE ALL ON SCHEMA wedding_history FROM PUBLIC;
CREATE TABLE IF NOT EXISTS wedding_history.removals (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  removed_at timestamptz NOT NULL DEFAULT now(),
  source_table text NOT NULL,
  former_row jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS wedding_history.rsvp_merges (
  archived_id uuid PRIMARY KEY REFERENCES public.invites(id),
  kept_id uuid NOT NULL REFERENCES public.invites(id),
  archived_at timestamptz NOT NULL DEFAULT now(),
  restored_at timestamptz,
  CHECK (archived_id <> kept_id)
);

CREATE OR REPLACE FUNCTION wedding_history.record_removal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  INSERT INTO wedding_history.removals (source_table, former_row)
  VALUES (TG_TABLE_NAME, to_jsonb(OLD));
  RETURN OLD;
END
$$;
REVOKE ALL ON FUNCTION wedding_history.record_removal() FROM PUBLIC;

CREATE OR REPLACE TRIGGER preserve_removed_address
  BEFORE DELETE ON public.address_submissions
  FOR EACH ROW EXECUTE FUNCTION wedding_history.record_removal();
CREATE OR REPLACE TRIGGER preserve_removed_guest
  BEFORE DELETE ON public.guests
  FOR EACH ROW EXECUTE FUNCTION wedding_history.record_removal();

CREATE TABLE IF NOT EXISTS wedding_history.rsvp_splits (
  second_guest_id uuid PRIMARY KEY,
  invite_id uuid NOT NULL,
  primary_guest_id uuid NOT NULL,
  original_name text NOT NULL,
  original_capacity integer NOT NULL,
  primary_name text NOT NULL,
  second_name text NOT NULL,
  split_at timestamptz NOT NULL DEFAULT now(),
  CHECK (primary_guest_id <> second_guest_id)
);

\set install_rsvp_view on
\ir rsvp-candidates.sql
\unset install_rsvp_view

-- The admin screen passes the revision it displayed. The operator script can
-- select a pair by ID alone. Both paths require full equality under the lock.
CREATE OR REPLACE FUNCTION wedding_history.archive_rsvp(older uuid, newer uuid, expected text)
RETURNS TABLE(archived_id uuid)
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
#variable_conflict use_column
BEGIN
  LOCK TABLE public.invites, public.guests, public.hotel_bookings, public.invite_events
    IN SHARE ROW EXCLUSIVE MODE;
  RETURN QUERY
    WITH logged AS (
      INSERT INTO wedding_history.rsvp_merges (archived_id, kept_id)
      SELECT c.older_id, c.newer_id FROM wedding_history.rsvp_candidates c
      WHERE c.older_id = older AND c.newer_id = newer
        AND (expected IS NULL OR c.revision = expected)
      ON CONFLICT (archived_id) DO UPDATE
        SET kept_id = excluded.kept_id, archived_at = clock_timestamp(), restored_at = NULL
        WHERE wedding_history.rsvp_merges.restored_at IS NOT NULL
      RETURNING rsvp_merges.archived_id
    )
    UPDATE public.invites SET deleted = true
    WHERE id IN (SELECT logged.archived_id FROM logged)
    RETURNING id;
END
$$;

CREATE OR REPLACE FUNCTION wedding_history.restore_rsvp(older uuid, expected text)
RETURNS TABLE(restored_id uuid)
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  LOCK TABLE public.invites IN SHARE ROW EXCLUSIVE MODE;
  RETURN QUERY
    WITH restored AS (
      UPDATE wedding_history.rsvp_merges m
      SET restored_at = clock_timestamp()
      FROM public.invites i
      WHERE m.archived_id = older AND m.restored_at IS NULL
        AND i.id = m.archived_id AND i.deleted
        AND (expected IS NULL OR md5(extract(epoch from m.archived_at)::text) = expected)
      RETURNING m.archived_id
    )
    UPDATE public.invites SET deleted = false
    WHERE id IN (SELECT archived_id FROM restored)
    RETURNING id;
END
$$;
REVOKE ALL ON FUNCTION wedding_history.archive_rsvp(uuid, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION wedding_history.restore_rsvp(uuid, text) FROM PUBLIC;

COMMIT;
