BEGIN;
CREATE SCHEMA IF NOT EXISTS vicinity;
CREATE TABLE IF NOT EXISTS vicinity.users (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 email text UNIQUE NOT NULL, salt text NOT NULL, digest text NOT NULL,
 created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS vicinity.sessions (
 token_hash text PRIMARY KEY, user_id bigint REFERENCES vicinity.users ON DELETE CASCADE NOT NULL,
 expires timestamptz NOT NULL DEFAULT now()+interval '7 days'
);
CREATE INDEX IF NOT EXISTS session_expiry ON vicinity.sessions(expires);
CREATE TABLE IF NOT EXISTS vicinity.limits (
 key text PRIMARY KEY, hits integer NOT NULL, expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS vicinity.identities (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 provider text NOT NULL, subject text NOT NULL, label text NOT NULL,
 UNIQUE(provider,subject)
);
CREATE TABLE IF NOT EXISTS vicinity.identity_sessions (
 token_hash text PRIMARY KEY, identity_id bigint NOT NULL REFERENCES vicinity.identities ON DELETE CASCADE,
 expires timestamptz NOT NULL DEFAULT now()+interval '7 days',
 proof text UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS vicinity.daily_stats(
 day date NOT NULL, event text NOT NULL, item int NOT NULL,
 hits bigint NOT NULL DEFAULT 1, PRIMARY KEY(day,event,item));
CREATE TABLE IF NOT EXISTS vicinity.orders(
 number text PRIMARY KEY, user_id bigint REFERENCES vicinity.users(id), identity_id bigint REFERENCES vicinity.identities(id),
 items jsonb NOT NULL, amount integer NOT NULL, delivery jsonb NOT NULL,
 status text NOT NULL DEFAULT 'Pending payment', link_id text UNIQUE, payment_url text, carrier text, tracking text,
 created timestamptz NOT NULL DEFAULT now(), CHECK(num_nonnulls(user_id,identity_id)=1));
COMMIT;
