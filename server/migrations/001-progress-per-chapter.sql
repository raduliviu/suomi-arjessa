-- Everything used to sit in one table, for one person and one chapter.
-- 'shared' is the passcode holder, until people have accounts.
CREATE TABLE IF NOT EXISTS items (kind TEXT, id TEXT, json TEXT NOT NULL, PRIMARY KEY (kind, id));

CREATE TABLE cards (
  user_id TEXT NOT NULL,
  word_id TEXT NOT NULL,
  json TEXT NOT NULL,
  PRIMARY KEY (user_id, word_id)
) STRICT;

CREATE TABLE steps (
  user_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  step_id TEXT NOT NULL,
  done INTEGER NOT NULL,
  position INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, chapter_id, step_id)
) STRICT;

CREATE TABLE flags (
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  text TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
) STRICT;

INSERT INTO cards SELECT 'shared', id, json FROM items WHERE kind = 'card' ORDER BY rowid;
INSERT INTO steps
  SELECT 'shared', 'cafe', id, json_extract(json, '$.done'), json_extract(json, '$.position'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM items WHERE kind = 'step' ORDER BY rowid;
INSERT INTO flags
  SELECT 'shared', id, json_extract(json, '$.text'), json_extract(json, '$.note'), json_extract(json, '$.createdAt')
  FROM items WHERE kind = 'flag' ORDER BY rowid;

DROP TABLE items;
