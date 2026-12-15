# MakeEmilyARagsdale.com

Wedding website for Emily Devery & Sam Ragsdale - February 27, 2027 - San Miguel de Allende, Mexico.

## Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Styling**: Tailwind CSS v4 + shadcn/ui
- **Database**: Neon Postgres + Drizzle ORM
- **Hosting**: Vercel (sragss-projects/makeemilyaragsdale-com)
- **Domain**: makeemilyaragsdale.com

## Pages

| Route | Purpose |
|-------|---------|
| `/` | Landing - date, names, location |
| `/schedule` | Event schedule |
| `/travel` | Travel and hotel information |
| `/explore` | San Miguel recommendations |
| `/dress-code` | Dress code |
| `/faq` | Frequently asked questions |
| `/rsvp` | Public RSVP form with hotel booking question |
| `/admin` | Password-protected dashboard |
| `/admin/rsvp/[id]` | Edit an RSVP |

## Getting Started

```bash
pnpm install
pnpm dev
```

Requires `.env.local` with:

```bash
DATABASE_URL="postgresql://..."
ADMIN_PASSWORD="..."
```

## Scripts

```bash
pnpm dev          # Local dev server
pnpm build        # Production build
pnpm db:push      # Push schema changes to Neon
pnpm db:seed      # Seed test RSVP data
pnpm db:studio    # Drizzle Studio
```

## RSVP

Guests use `/rsvp` directly. Each person answers for each event. Saturday guests choose a main course. Anyone attending can add dietary notes and indicate whether they plan to book at the Belmond. Changes to an existing reply go through an organizer.

The browser can reuse the last submission ID for an identical request for up to 90 days. The server compares stored answers before acknowledging a retry. A database lock and a unique key catch identical public submissions during a rolling ten-minute window, even in a different guest order. Later replies from other browsers or replies with changed details can still appear as separate groups. Review repeated names in admin before relying on totals.

## Reviewing and reconciling the guest list

1. Take a restorable database snapshot. Test the steps below on a private branch of that snapshot. Use a direct PostgreSQL connection with the target selected through libpq settings such as `PGSERVICE`. Confirm the host and database with `psql -X -c '\conninfo'`. Keep guest exports and database credentials out of Git.
2. Record the current active group, guest, Friday, Saturday and hotel totals. Check **Review RSVPs** in admin for repeated names, shared name fields and incomplete answers. **Check households** shows partial and uncertain mailing matches. These labels do not contribute to projected additions. Pending guests already have an RSVP record. A shared street, phone number, email or surname is insufficient evidence to merge.
3. Preview exact duplicate candidates. This command runs a read-only transaction and works before installing the safeguards.

   ```sh
   psql -X -v ON_ERROR_STOP=1 -f scripts/reconcile-rsvps.sql
   ```

4. Compare both groups in `/admin/rsvp/<id>`. Verify primary guests, attendance, meals, dietary needs, notes, contact details, booking information and any subsequent correspondence. Keep conflicting responses for manual review. Split shared names only after verifying each person's details. Preserve historical meals even when the current menu differs.
5. Install the safeguards before archiving. This transactional migration checks existing rows, adds indexes, records splits and merges and retains deleted addresses and guests in the restricted `wedding_history` schema. Treat that history as private guest data. The application can run without the migration. Admin disables the new operations until their safeguards are present. The migration is separate from `db:push`. Use psql with the adjacent `rsvp-candidates.sql` file in place.

   ```sh
   psql -X -v ON_ERROR_STOP=1 -f scripts/rsvp-safeguards.sql
   ```

6. In **Review RSVPs**, compare the exact pair and its impact on both days. Choose **Archive older reply** and confirm. The database briefly locks the relevant tables, rechecks every answer and refuses to archive the older group if it has activity events. It hides the older reply while keeping the original guest and hotel records. For the command-line equivalent, set `older_id` and `newer_id` from the preview.

   ```sh
   psql -X -v ON_ERROR_STOP=1 -v archive="$older_id" -v keep="$newer_id" -f scripts/reconcile-rsvps.sql
   ```

7. Rerun the preview and compare totals. The command-line version returns one ID on success. Zero returned rows means nothing changed. To reverse a logged archive, choose **Restore reply** in the same admin panel or use the command below. Verify the original counts.

   ```sh
   psql -X -v ON_ERROR_STOP=1 -v restore="$older_id" -f scripts/reconcile-rsvps.sql
   ```

Repeat the review on a fresh snapshot before applying an approved change to the live database. Use `pnpm db:seed` only for an empty test database. It skips databases containing wedding records.

Run the database regression test with `psql -X -f tests/reconcile-rsvps.sql` on a disposable local database after installing the safeguards. It checks rejected changes, exact archiving, replay, undo and activity history inside a transaction that rolls back.

### Other organizer actions

- For a single shared decline, open the RSVP and use **Split this decline into two guests** after verifying both names. The tool requires both days declined and no ambiguous meal, dietary or plus-one data. The existing guest keeps their contact details. The second guest gets a separate ID and both declines. The original name and capacity remain in `wedding_history.rsvp_splits`.
- In **Addresses**, search or filter for incomplete entries and possible duplicates. Archiving requires the database recovery trigger. The original row remains in `wedding_history.removals`. Check for a newer entry before restoring any address.
- When using a separate application role, check schema usage, candidate view read access, merge table read/insert/update, split log insert and execution of both reconciliation functions. Run the review on a private branch with the actual application role. The functions run with the caller’s table privileges.

## Admin

- **URL**: makeemilyaragsdale.com/admin
- **Password**: Set via `ADMIN_PASSWORD`
- **API**: Set a separate `ADMIN_API_TOKEN` to enable bearer authentication for `/api/admin`.
- **Session signing**: Set `ADMIN_SESSION_SECRET` to use a separate signing secret. If unset, sessions are signed using `ADMIN_PASSWORD`.
- Click a guest group in the table to edit guest details, hotel booking status, and booking value
- Create manual RSVP records with the "+ New RSVP" button
