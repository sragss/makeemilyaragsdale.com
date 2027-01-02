-- Independent of RSVP identities. Apply before publishing tracked links.
CREATE TABLE IF NOT EXISTS weekend_recipients (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  household text NOT NULL
);
CREATE TABLE IF NOT EXISTS weekend_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token uuid REFERENCES weekend_recipients(token),
  target text NOT NULL,
  ip text,
  location text NOT NULL,
  agent text NOT NULL,
  automated boolean NOT NULL,
  clicked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS weekend_clicks_time ON weekend_clicks(clicked_at);
CREATE INDEX IF NOT EXISTS weekend_clicks_token ON weekend_clicks(token);
