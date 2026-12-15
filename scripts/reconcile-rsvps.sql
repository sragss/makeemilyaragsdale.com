-- Default is read-only. With safeguards installed, -v archive=UUID -v keep=UUID
-- archives an exact pair. Use -v restore=UUID to undo a logged archive.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '5s';
\if :{?restore}
  SELECT * FROM wedding_history.restore_rsvp(:'restore'::uuid, NULL);
\else
  \if :{?archive}
    SELECT * FROM wedding_history.archive_rsvp(:'archive'::uuid, :'keep'::uuid, NULL);
  \else
    SET TRANSACTION READ ONLY;
    \unset install_rsvp_view
    \ir rsvp-candidates.sql
  \endif
\endif
COMMIT;
