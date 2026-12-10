-- Weighin schema.
-- accounts: one login per profile. Phone stored only as an HMAC (plus last 4 digits to show), PIN only as a salted PBKDF2 hash.
CREATE TABLE IF NOT EXISTS accounts (
  id           TEXT PRIMARY KEY,
  phone_hash   TEXT NOT NULL UNIQUE,
  phone_tail   TEXT NOT NULL,
  pin_salt     TEXT NOT NULL,
  pin_hash     TEXT NOT NULL,
  failed       INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  created_at   TEXT NOT NULL,
  profile      TEXT,            -- the profile this login opens
  first_name   TEXT,
  last_name    TEXT
);
-- Sign-in sessions (token stored only as a SHA-256 hash).
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  account    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_account ON sessions (account);
-- Which accounts can see which profiles.
CREATE TABLE IF NOT EXISTS account_profiles (
  account  TEXT NOT NULL,
  profile  TEXT NOT NULL,
  added_at TEXT NOT NULL,
  PRIMARY KEY (account, profile)
);
CREATE INDEX IF NOT EXISTS account_profiles_profile ON account_profiles (profile);
-- All profile data: weigh-ins, steps, profile details, settings.
CREATE TABLE IF NOT EXISTS pdocs (
  profile    TEXT NOT NULL,
  collection TEXT NOT NULL,
  id         TEXT NOT NULL,
  data       TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (profile, collection, id)
);
