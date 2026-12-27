-- The address of the page a report was made on. Unknown for older ones.
ALTER TABLE flags ADD COLUMN page TEXT NOT NULL DEFAULT '';
