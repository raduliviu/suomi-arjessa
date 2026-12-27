# Finnish app

A personal app for learning everyday Finnish, one real situation at a time. First chapter: at the café.

- Run it: `pnpm install && pnpm run build && APP_PASSCODE=<at least 8 characters> pnpm start`, then open http://localhost:8787
- While changing it: run `pnpm start` as above, plus `pnpm run dev`
- Check it: `pnpm check`, `pnpm test`, and `pnpm run build && node tests/e2e.mjs` for the browser walkthrough, and `pnpm run build:preview && node tests/voices.mjs` for the voice menu
- Lessons live in `content/`. The full A1 plan is in `docs/a1-curriculum.md`.
- Progress is saved in `data/progress.db`.

Needs Node 24.11 or newer (not 25), and pnpm. The Finnish has not yet been checked by a Finnish speaker.
