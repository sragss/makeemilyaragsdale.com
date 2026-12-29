-- Apply before enabling TRAVEL_PLANS_ENABLED. No RSVP or address changes.
CREATE TABLE travel_plans (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  arrival text NOT NULL,
  departure text NOT NULL,
  hotel text NOT NULL,
  introductions boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);
