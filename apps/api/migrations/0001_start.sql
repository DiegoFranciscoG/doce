-- A verdict somebody chose to share. No video, no name and no address of whoever made it.
CREATE TABLE shares (
  id TEXT PRIMARY KEY,
  facts TEXT NOT NULL,
  call TEXT NOT NULL,
  guidance TEXT NOT NULL,
  competition TEXT,
  home TEXT,
  away TEXT,
  played_on TEXT,
  minute INTEGER,
  links TEXT NOT NULL DEFAULT '[]',
  delete_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX shares_by_expiry ON shares (expires_at);

-- Answers of YouTube's search, kept for one day so that the same play does not spend the quota twice.
CREATE TABLE searches (
  words TEXT PRIMARY KEY,
  result TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);

-- Searches spent per day. YouTube allows 100 and counts the day in Pacific time.
CREATE TABLE quota (
  day TEXT PRIMARY KEY,
  used INTEGER NOT NULL
);
