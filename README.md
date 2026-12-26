# Finnish app

A personal app for learning everyday Finnish, one real situation at a time. First chapter: at the café.

- Run it: `npm install && npm run build && APP_PASSCODE=<at least 8 characters> npm start`, then open http://localhost:8787
- While changing it: run `npm start` as above, plus `npm run dev`
- Check it: `npm test`, and `npm run build && node tests/e2e.mjs` for the browser walkthrough, and `npm run build:preview && node tests/voices.mjs` for the voice menu
- Lessons live in `content/`. The full A1 plan is in `docs/a1-curriculum.md`.
- Progress is saved in `data/progress.db`.

Needs Node 22.18 or newer. The Finnish has not yet been checked by a Finnish speaker.
