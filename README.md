# Finnish app

An app for learning everyday Finnish, one real situation at a time. First chapter: at the café. No account is needed to try it: progress then stays in the browser.

- Run it: `pnpm install && pnpm run build && APP_PASSCODE=<at least 8 characters> pnpm start`, then open http://localhost:8787
- While changing it: run `pnpm start` as above, plus `pnpm run dev`
- Check it: `pnpm check`, `pnpm test`, and `pnpm run build && pnpm run build:preview && pnpm test:browser` for the browser tests
- Lessons live in `content/`. The full A1 plan is in `docs/a1-curriculum.md`.
- With the passcode, progress is saved in `data/progress.db`.

Needs Node 24.11 or newer (not 25), and pnpm. The Finnish has not yet been checked by a Finnish speaker.
