-- Progress now belongs to a person, and goes when they do.
-- What the passcode holder saved waits in the old tables until the owner signs in.
ALTER TABLE cards RENAME TO old_cards;
ALTER TABLE steps RENAME TO old_steps;

CREATE TABLE cards (
  user_id TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
  word_id TEXT NOT NULL,
  json TEXT NOT NULL,
  PRIMARY KEY (user_id, word_id)
) STRICT;

CREATE TABLE steps (
  user_id TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
  chapter_id TEXT NOT NULL,
  step_id TEXT NOT NULL,
  done INTEGER NOT NULL,
  position INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, chapter_id, step_id)
) STRICT;
