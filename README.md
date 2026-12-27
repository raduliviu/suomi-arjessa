# Finnish app

An app for learning everyday Finnish, one real situation at a time. First chapter: at the café. No account is needed to try it: progress then stays in the browser.

- Run it: `pnpm install && pnpm run build && OWNER_EMAIL=you@example.com pnpm start`, then open http://localhost:8787
- Sign in with your email. No email is sent yet: the code is printed in the terminal.
- While changing it: run `pnpm start` as above, plus `pnpm run dev`
- Check it: `pnpm check`, `pnpm test`, and `pnpm run build && pnpm run build:preview && pnpm test:browser` for the browser tests
- Lessons live in `content/`. The full A1 plan is in `docs/a1-curriculum.md`.
- When you're signed in, progress is saved in `data/progress.db`.

Settings, all optional on your own computer:

| Setting              | What it does                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| `OWNER_EMAIL`        | This person sees the reports of wrong Finnish, and gets the progress saved before there were accounts.   |
| `BETTER_AUTH_SECRET` | Signs the sign-in cookies, at least 32 characters. Without it, one is made and kept beside the database. |
| `BETTER_AUTH_URL`    | The site's own address. Normally `http://localhost:8787`.                                                |
| `PORT`               | Normally 8787.                                                                                           |
| `DB_PATH`            | Normally `data/progress.db`. Elsewhere in the project, end it in `.db` so Git ignores it.                |

With `NODE_ENV=production` the server refuses to start until an email service is connected in `server/mail.ts`.

Needs Node 24.11 or newer (not 25), and pnpm. The Finnish has not yet been checked by a Finnish speaker.
