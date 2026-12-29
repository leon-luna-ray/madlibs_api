CREATE TABLE stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  headline TEXT NOT NULL,
  section TEXT NOT NULL,
  dateline TEXT NOT NULL,
  parts TEXT NOT NULL,
  photo TEXT,
  caption TEXT,
  source TEXT NOT NULL CHECK (source IN ('starter', 'ai')),
  week TEXT UNIQUE,
  model TEXT,
  published_at TEXT NOT NULL
);

CREATE INDEX stories_published ON stories (published_at DESC, id DESC);
