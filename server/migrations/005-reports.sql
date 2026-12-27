-- Anyone can report Finnish that looks wrong. A report doesn't say who sent it.
CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  note TEXT NOT NULL,
  page TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
INSERT OR IGNORE INTO reports SELECT id, text, note, page, created_at FROM flags ORDER BY rowid;
DROP TABLE flags;
