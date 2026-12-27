# Real site, stage 2: accounts. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the one shared passcode with a private account for each person, opened with a six-digit code sent by email, and carry a guest's progress into it.

**Architecture:** Better Auth runs inside the existing Hono server and uses the same `node:sqlite` database. Its routes sit under `/api/auth/`, and only the four the app needs are reachable. Our own routes take the person from the Better Auth session. The browser keeps its two stores: guest and account.

**Tech Stack:** Better Auth 1.7.32 with its email OTP plugin, Hono, Zod, `node:sqlite`, React 19, TanStack Router, Vite+, Playwright Test.

**Spec:** `docs/superpowers/specs/2026-12-27-real-site-design.md`, sections "Accounts", "Data and server" and "Done when, Stage 2".

## What the trial showed

Tried on 27 December 2026 in a throwaway copy, with Better Auth 1.7.32 and Node 24.22:

- **The open question is settled.** Table setup and sign-in work with `node:sqlite`. `better-sqlite3` is not needed. The version passes the 3-day rule without an exception.
- Hashed codes, 5 minutes, 3 tries, replacing an old code, 90 days and renewal all work.
- **It stores the network address and browser name of each session by default.** A `session.create.before` hook that sets both to `null` stops that. Don't use `disableIpTracking`: it can turn off the limits per address too.
- **When sending an email fails, it still answers "success".** Task 1 has the way round this.
- **Deleting is allowed without a new code for a day after signing in.** The spec asks for a fresh code every time, so we use our own route.
- Renewing the 90 days sends a new cookie. When the server calls `getSession` itself, it must pass that cookie on, or people are signed out after 90 days however often they visit.
- The browser client adds about 11 KB, compressed.

## Global Constraints

- Node `^24.11.0 || >=26.0.0`. pnpm only. Packages at least 3 days old. **No `minimumReleaseAgeExclude`, ever.**
- Code style: single quotes, no semicolons. `pnpm check` stays clean.
- Lesson text and Finnish stay exactly as they are. Never write new Finnish.
- Never edit migrations 001 and 002. Never rename or remove word, chapter or step ids.
- Only an email address is collected. No name, no password.
- Codes: six digits, 5 minutes, 3 tries, stored hashed. A new one after 60 seconds, at most 5 an hour per email address. All counts survive a restart.
- Signed in for 90 days, renewed as the app is used.
- The person always comes from the session, never from the request.
- `OWNER_EMAIL` and `BETTER_AUTH_SECRET` come from the environment, never from the code. Never log a code in production.
- No streaks, guilt or pop-ups. "Keep your progress" stays a card.
- 4.5:1 contrast, 44 px touch targets, visible focus, keyboard use, light and dark.
- Not in this stage: Google, passkeys, changing your email address, hosting, choosing or connecting an email service, a privacy page.
- Commit straight to `main` as `Claude <noreply@anthropic.com>` with the co-author line. Add files by name. Push only when the user says so.

## Review Focus

1. **Two people, one browser.** One tab holds unsaved answers from person A while another tab signs in as person B: A's answers must never be saved to B. *(Task 3)*
2. **Guest work done while the combining request is on its way**, in this tab or another: it must not be deleted with the copy that was sent. *(Task 5)*
3. **One damaged or unknown word in guest progress** must not block the rest from being saved, now or on every later try. *(Task 5)*
4. **The email can't be sent:** the person is told, isn't sent to the code step, and can try again without waiting a minute. *(Tasks 1 and 3)*
5. **A visitor sends a made-up network address header** to escape the limits: it is ignored. *(Task 1)*

## Files

```
server/settings.ts               reads and checks the environment
server/auth.ts                   Better Auth, set up for this app
server/mail.ts                   the one function that sends an email
server/limits.ts                 counts per email and per network address
server/merge.ts                  combines two people's worth of progress, no database
server/migrations/003-accounts.sql, 004-own-progress.sql, 005-reports.sql
server/db.ts, app.ts, schemas.ts, main.ts
src/lib/auth.ts                  Better Auth's client, and its errors in plain words
src/lib/combine.ts               sends guest progress and clears it safely
src/lib/store/                   guest.ts, server.ts, types.ts
src/lib/progress-context.ts, src/App.tsx
src/screens/SignIn.tsx, Settings.tsx, Today.tsx, Reports.tsx, bits.tsx
src/components/CodeField.tsx     the six-digit box, for signing in and deleting
```

---

### Task 1: Better Auth on the server

The passcode keeps working until Task 3.

**Files:** Create `server/settings.ts`, `auth.ts`, `mail.ts`, `limits.ts`, `migrations/003-accounts.sql`, `tests/auth.test.ts`. Modify `server/db.ts`, `app.ts`, `main.ts`, `package.json`, lockfile.

**Interfaces:**
- Produces `settings(env: NodeJS.ProcessEnv): Settings`, with `{ production: boolean; secret: string; url: string; ownerEmail?: string; port: number; dbPath: string }`. Throws an `Error` whose message names the missing setting.
- Produces `type SendCode = (to: string, code: string) => Promise<void>` and `printCode: SendCode` in `mail.ts`.
- Produces `createAuth({ db, secret, url, production, sendCode }): Auth`.
- Produces `limits(db)` with `take(key: string, rules: { max: number; within: number }[], now: Date): number`: records one use and returns 0, or records nothing and returns the seconds to wait. Also `giveBack(key)`, which removes the newest use.
- Produces `clientAddress(c: Context): string`.
- `createApp` gains `auth: Auth`. `openDb` also exposes `raw: DatabaseSync` and `tidy(now: Date): void`.

- [ ] **Step 1: Install.** `pnpm add better-auth@1.7.32`. Expected: installs, and `grep -c minimumReleaseAgeExclude pnpm-workspace.yaml` prints 0.

- [ ] **Step 2: Write the failing tests** in `tests/auth.test.ts`. Use a real in-memory database and a `sendCode` that collects codes in an array. Send requests with `app.request`.

  - `the right code signs in, and creates one account however the address is typed`: `A@Example.com`, then `a@example.com`, gives one row in `user`.
  - `a wrong code is refused, and a third wrong one uses the code up`: three times 400 `INVALID_OTP`, then the right code is refused too.
  - `an old code stops working when a new one is sent`.
  - `an expired code says so`: move `verification.expiresAt` into the past; 400 `OTP_EXPIRED`.
  - `codes are not stored as typed`: no `verification` value contains the code.
  - `a new code needs 60 seconds, and an hour allows five`: 429 with `{ code: 'CODE_TOO_SOON', retryAfter }`, `retryAfter` between 1 and 60. The sixth in an hour gives `CODE_TOO_MANY`. Checked again on a second app using the same database file.
  - `a code that could not be sent is reported and does not count`: `sendCode` throws; 502 `EMAIL_NOT_SENT`; the next request sends straight away.
  - `asking looks the same whether or not the account exists`: same status and body.
  - `a session holds no network address or browser name`: both columns are `null`.
  - `a made-up address header does not escape the limits`: 11 requests for 11 different emails in a minute, each with a different `x-client-ip` and `x-forwarded-for`; the last is 429.
  - `only the four routes the app uses exist`: 404 for `/api/auth/update-user`, `/delete-user`, `/sign-up/email`, `/email-otp/request-password-reset`, `/list-sessions`; 400 for a code request with `type: 'forget-password'`.
  - `another site cannot ask for a code`: `origin: https://evil.example` is 403.
  - `the migration has every table Better Auth wants`: `getMigrations(auth.options)` after `openDb` has empty `toBeCreated` and `toBeAdded`. This catches a Better Auth upgrade that needs a new migration.
  - In the same file, for `settings`: production without `BETTER_AUTH_SECRET`, with one under 32 characters, or without `BETTER_AUTH_URL` throws and names it. Production always throws "No email service is set up yet", until going public adds one.

- [ ] **Step 3: Run them.** `pnpm test auth`. Expected: FAIL, because `server/auth.ts` doesn't exist.

- [ ] **Step 4: Write `003-accounts.sql`.** Better Auth's own SQL from `compileMigrations()` for the tables `user`, `session`, `account`, `verification` and `rateLimit` with their three indexes, copied as it is. Plus:

```sql
CREATE TABLE uses (key TEXT NOT NULL, at INTEGER NOT NULL) STRICT;
CREATE INDEX uses_key ON uses (key, at);
```

- [ ] **Step 5: Implement `createAuth`** with these options:

```ts
session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 },
rateLimit: { enabled: true, storage: 'database' },
telemetry: { enabled: false },
advanced: { ipAddress: { ipAddressHeaders: ['x-client-ip'] } },
trustedOrigins: production ? [] : ['http://localhost:*'],
databaseHooks: { session: { create: { before: async (s) => ({ data: { ...s, ipAddress: null, userAgent: null } }) } } },
plugins: [emailOTP({ storeOTP: 'hashed', rateLimit: { window: 60, max: 10 }, sendVerificationOTP })],
```

  - The plugin already uses six digits, 5 minutes and 3 tries.
  - Reporting a failed email: `sendVerificationOTP` runs inside an `AsyncLocalStorage<{ failed: boolean }>`. It catches the error, logs it without the code or address, and sets `failed`. Our route starts that storage around `auth.handler` and answers 502 `EMAIL_NOT_SENT` when it is set. Allow a send 10 seconds, then count it as failed.

- [ ] **Step 6: Mount the four routes in `app.ts`**, before the passcode check: `POST` for `email-otp/send-verification-otp`, `sign-in/email-otp`, `sign-out` and `revoke-sessions`. Everything else under `/api/auth/` is 404.
  - The code route checks the body with Zod (`email` trimmed and lower-cased, `type` exactly `'sign-in'`), then `take('code:' + email, [{ max: 1, within: 60 }, { max: 5, within: 3600 }], now)`, and `giveBack` after a failed send.
  - Requests are passed on with `x-client-ip` replaced by `clientAddress(c)`, which reads the connection through `getConnInfo` and falls back to `127.0.0.1` when there is none, as in tests. Behind a hosting company's proxy this needs one more setting; that belongs to going public.

- [ ] **Step 7: Settings and start-up.** Outside production, without `BETTER_AUTH_SECRET`, make a random one once and keep it in `secret` beside the database, readable only by the owner of the file (`mode: 0o600`), so a restart doesn't sign everyone out. `printCode` prints `Code for <email>: <code>`. `tidy` deletes ended sessions and codes, `uses` older than an hour and `rateLimit` rows older than a day. Run it at start and once a day.

- [ ] **Step 8: Run everything.** `pnpm check && pnpm test`. Expected: PASS, with the old passcode tests still green.

- [ ] **Step 9: Commit** "Add email-code sign-in to the server".

---

### Task 2: Progress that belongs to a person

**Files:** Create `server/merge.ts`, `migrations/004-own-progress.sql`, `tests/merge.test.ts`. Modify `server/db.ts`, `tests/db.test.ts`.

**Interfaces:**
- Consumes `furthest` from `src/lib/progress.ts`.
- Produces `merge(a: Progress, b: Progress): Progress`, where `Progress = { cards: Record<string, CardJson>; steps: Record<string, Record<string, StepRow>> }`.
- `Db` gains `combine(userId: string, other: Progress): Progress`, `adoptOld(userId: string): void` and `deleteUser(userId: string): void`. Until Task 3, `SHARED` reads and writes the `old_` tables.

- [ ] **Step 1: Write the failing tests** in `tests/merge.test.ts`:
  - `a step done on either side is done`: `{done: true, position: 0}` with `{done: false, position: 7}` gives done, position 0, either way round.
  - `otherwise the further place wins`: 3 and 7 give 7. The later `updatedAt` is kept.
  - `the side reviewed last wins a word`, and `if equal, the one with more reviews`. A card without `last_review` counts as oldest.
  - `words and chapters on one side only are kept`.
  - `merging twice changes nothing`: `merge(merge(a, b), b)` equals `merge(a, b)`.

  And with a real database:
  - `combining succeeds as a whole or not at all`: a card that can't be stored leaves the account exactly as it was.
  - `the owner takes over the old progress once`: `adoptOld` combines the `old_` rows and empties them; a second call changes nothing.
  - `deleting a person removes every row of theirs and nobody else's`: check `user`, `session`, `account`, `verification`, `cards`, `steps` and `uses` for the id and the email.
  - In `tests/db.test.ts`: `passcode progress survives the move`: a database at 002 with cards and steps ends up in `old_cards` and `old_steps`, and `.before-003` is left beside it.

- [ ] **Step 2: Run them.** `pnpm test merge db`. Expected: FAIL.

- [ ] **Step 3: Write `004-own-progress.sql`.** Rename `cards` and `steps` to `old_cards` and `old_steps`. Create new ones with the same columns and keys, and `user_id TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE`. `node:sqlite` enforces this by default.

- [ ] **Step 4: Implement.** `combine`, `adoptOld` and `deleteUser` each run in one transaction.

- [ ] **Step 5: Run.** `pnpm check && pnpm test`. Expected: PASS.

- [ ] **Step 6: Commit** "Let progress belong to a person".

---

### Task 3: Sign in with a code

The passcode disappears here. The server and the app change together, so the app works before and after.

**Files:** Create `src/lib/auth.ts`, `src/components/CodeField.tsx`, `tests/browser/sign-in.spec.ts`. Modify `server/app.ts`, `db.ts`, `schemas.ts`, `main.ts`, `src/App.tsx`, `src/lib/store/server.ts`, `types.ts`, `progress-context.ts`, `src/screens/SignIn.tsx`, `tests/server.test.ts`, `tests/browser/fixtures.ts`, and every test that uses the passcode.

**Interfaces:**
- `GET /api/state` answers `{ user: { id, email, isOwner }, cards, steps, flags }`. `flags` is empty for everyone but the owner, until Task 4.
- `Store.load()` for an account also gives `user`.
- `Progress` gains `user?: { email: string; isOwner: boolean }`, `sendCode(email): Promise<Problem | undefined>` and `signIn(email, code): Promise<Problem | undefined>`. `Problem = { text: string; wait?: number; newCode?: boolean }`.
- `CodeField({ value, onChange, problem })`.
- Fixtures: `signIn(page, email?)`, and `site.code(email): Promise<string>`, which reads the newest code from the server's output. `learner` signs in through the API and is the owner.

- [ ] **Step 1: Write the failing server tests:**
  - `two people cannot see or change each other's progress`: A saves a card and a step; B's state is empty; B saves the same word; A's is unchanged.
  - `an answer meant for someone else is refused`: B's cookie with header `x-user-id: <A's id>` gives 401 and saves nothing.
  - `using the app renews the sign-in`: after moving `session.updatedAt` back 10 days, `GET /api/state` answers with a new cookie of 7776000 seconds.
  - `the owner is the person with OWNER_EMAIL`, whatever its capitals, and gets the old progress on the first `GET /api/state`. Nobody is the owner when it isn't set.
  - `the passcode no longer opens anything`: `/api/login` is 404 and an old `session` cookie is 401.

- [ ] **Step 2: Write the failing browser tests** in `sign-in.spec.ts`:
  - `email, then code, then back to where you were`, starting at `/sign-in?returnTo=/words`.
  - `a wrong code, an expired code, too many requests and a failed email each say what to do`. Answer the request in the test with `page.route` for each.
  - `the email stays filled in when the code step goes back`.
  - `a new code can be asked for after the wait`: the button shows the seconds and is off until then. Use Playwright's clock.
  - `the code box takes a pasted code with a space in it`: `123 456`.
  - `answers waiting from one person are not saved to the next`: go offline mid-lesson as A, clear the cookies, go online, sign in as B; B has no cards.
  - `the same person signing in again keeps what was waiting`: the existing test, with codes.
  - `another tab signing in as someone else cannot receive this tab's answers`.

- [ ] **Step 3: Run them.** Expected: FAIL.

- [ ] **Step 4: Server.** Replace the passcode check with one that calls `auth.api.getSession({ headers, returnHeaders: true })`, copies any `set-cookie` to the answer, and sets `c.var.user`. If `x-user-id` is present and differs, answer 401. Remove `APP_PASSCODE`, `loginSchema`, `/api/login`, `/api/logout` and `SHARED` for cards and steps.

- [ ] **Step 5: Client.** `src/lib/auth.ts` uses `createAuthClient` with `emailOTPClient()`. The account store remembers whose changes are waiting and sends that id as `x-user-id`. After a code is accepted: load the state, drop waiting changes if the id differs, otherwise send them, then show the account. The refresh on returning to a tab also replaces everything when the person has changed.

  Exact wording:

| When | Text |
|---|---|
| Email step, title and help | "Sign in" / "We'll email you a six-digit code. New here? This creates your account." |
| Code step | "Check your email" / "We sent a code to {email}. It works for 5 minutes." |
| Buttons | "Email me a code", "Sign in", "Send a new code", "Send a new code in {n} s", "Use another email" |
| Wrong code | "That code isn't right. Check the newest email, or ask for a new code." |
| Expired | "That code has expired. Ask for a new one." |
| Too many tries | "Too many tries with that code. Ask for a new one." |
| Too soon, or too many | "You can ask for a new code in {n} seconds." / "That's a lot of codes. Try again in {n} minutes." |
| Not an email address | "That doesn't look like an email address." |
| Email not sent | "The email couldn't be sent. Try again." |
| No connection | "Can't reach the server. Check your connection." |

  The code box is one field: `inputmode="numeric"`, `autocomplete="one-time-code"`, spaces removed. The email field has `type="email"` and `autocomplete="email"`. Errors sit under the field with `role="alert"` and `aria-describedby`. Focus moves to the code box on the second step. The existing "You've been signed out" message stays.

- [ ] **Step 6: Run everything.** `pnpm check`, then the build, then `pnpm test` and `pnpm test:browser` together. Expected: PASS. `grep -rni passcode src server tests` finds only migration 001.

- [ ] **Step 7: Look** at both steps and each error at 375 and 1280 px, in light and dark.

- [ ] **Step 8: Commit** "Sign in with an emailed code instead of a passcode".

---

### Task 4: Reports from everyone

**Files:** Create `migrations/005-reports.sql`. Modify `server/app.ts`, `db.ts`, `schemas.ts`, `src/screens/bits.tsx`, `Reports.tsx`, `Settings.tsx`, `src/routes/_menu/reports.tsx`, `src/App.tsx`, `src/lib/store/*`, `src/lib/progress-context.ts`, tests.

**Interfaces:**
- `POST /api/reports` (anyone), `GET /api/reports` and `DELETE /api/reports/:id` (owner; 404 for everyone else).
- `sendReport(report): Promise<boolean>` in `src/lib/reports.ts`. `flags`, `addFlag` and `removeFlag` leave `Store` and `AppState`; `flag` and `unflag` leave `Progress`.

- [ ] **Step 1: Write the failing tests:**
  - Server: `a guest can report, and the row says nothing about who sent it`: the table's columns are exactly `id, text, note, page, created_at`.
  - Server: `ten reports an hour per network address`, then 429. `only the owner can read or remove them`: 404 for a guest and for another person. `text and note over 300 characters are 400`.
  - Migration: `the old list becomes reports`.
  - Browser: `a guest reports from a lesson, and the owner finds it at /reports`. `if it can't be sent, the note stays in the box`, with "That couldn't be sent. Try again."

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `005-reports.sql` creates `reports`, copies `flags` with `INSERT OR IGNORE`, and drops `flags`. The form says "This is sent to the person who runs the site." After sending: "Sent. Thank you." `isOwner` in the router's context comes from `user.isOwner`. The Reports page loads its list in the route's `loader`. The single-file preview has no server, so it hides the button.

- [ ] **Step 4: Run everything.** Expected: PASS.

- [ ] **Step 5: Commit** "Let everyone report Finnish that looks wrong".

---

### Task 5: Take guest progress along

**Files:** Create `src/lib/combine.ts`, `tests/combine.test.ts`, `tests/browser/combine.spec.ts`. Modify `server/app.ts`, `schemas.ts`, `src/lib/store/guest.ts`, `src/App.tsx`, `src/routes/__root.tsx`, `src/screens/Today.tsx`, `Settings.tsx`.

**Interfaces:**
- `POST /api/progress` with `{ cards, steps }` answers with the account's combined state. Its own size limit is 256 KB; the other routes keep 16 KB.
- `guestStore` gains `copy(): { text: string; progress: { cards; steps } } | undefined` and `clearIf(text: string): boolean`, which clears only if nothing has changed since.
- `combineGuest(guest, send): Promise<'nothing' | 'done' | 'retry' | 'refused'>`.

- [ ] **Step 1: Write the failing tests.**
  - Server: `guest progress joins an account that already has some`, one case per rule from Task 2. `unknown or damaged words are left out and the rest is kept`. `sending it twice changes nothing`. `signed out is 401`.
  - `combine.test.ts`: `the browser's copy goes only after the server confirms`: kept after a failure and after a 500. `work added while it was being sent is kept and sent next`.
  - Browser: `a guest who signs in finds their progress in the account`, and signing out afterwards shows an empty guest. `if combining fails, the page says so and tries again`, also after a reload. `a guest's work in another tab during sign-in is not lost`.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Combine after signing in and whenever the app opens signed in with guest progress present. If it changed meanwhile, send again. After `retry`, try again every 4 seconds and show: "Your progress from this browser isn't in your account yet. I'll keep trying." After `refused`, stop, keep the copy, and say: "Your progress from this browser couldn't be added. It's still saved here."

- [ ] **Step 4: The cards.** Guests with progress see on Today: "Keep your progress" / "It's only in this browser for now, and may be cleared. Add your email to save it." with the button "Save with email". Settings offers the same button. Both lead to `/sign-in` and back. When the browser can't keep anything, the existing text stays, followed by the same button.

- [ ] **Step 5: Run everything, and look** at Today and Settings at 375 and 1280 px, in light and dark. Expected: PASS.

- [ ] **Step 6: Commit** "Take guest progress along when signing in".

---

### Task 6: Your account in Settings

**Files:** Modify `server/app.ts`, `src/screens/Settings.tsx` and its CSS Module, `src/lib/progress-context.ts`, `src/App.tsx`. Create `tests/browser/account.spec.ts`.

**Interfaces:**
- `GET /api/account/export` answers a file `suomi-arjessa.json` with `{ email, exportedAt, words, steps }`.
- `POST /api/account/delete` with `{ code }` answers 204.
- `Progress` gains `signOutEverywhere()` and `deleteAccount(code)`.

- [ ] **Step 1: Write the failing tests.**
  - Server: `the download holds your own data and nobody else's`. `deleting needs a fresh code`: without one 400, with a wrong one 400 and nothing deleted, with the right one 204. `nothing is left after deleting`: search every table for the id and the email. `the code must be for your own address`. `signing out everywhere ends the other device's session`.
  - Browser: `Settings shows your email`. `delete asks for a code, then says it can't be undone, then leads to Welcome`. `after deleting, no progress is left in the browser`. `sign out everywhere saves first`, like signing out.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** The delete route checks the code with `auth.api.signInEmailOTP({ body: { email: user.email, otp: code } })`, which counts tries and uses the code up, then calls `db.deleteUser`. The session this creates is removed with everything else. The code is requested through the same route as signing in, so the same limits hold. If the account being deleted has changes waiting, drop them.

  Settings, in this order: email, "Sign out", "Sign out everywhere", "Download my data", and apart from the rest "Delete my account". The last question: "Delete your account?" / "Your email, finished steps and practised words will be gone. This can't be undone." / "Keep it" / "Delete it".

- [ ] **Step 4: Run everything, and look** at Settings at 375, 768 and 1280 px, in light and dark. Expected: PASS.

- [ ] **Step 5: Commit** "Add your account to Settings".

---

### Task 7: Documents and a last look

**Files:** Modify `README.md`, `CLAUDE.md`, `.github/workflows/check.yml` only if a setting is needed.

- [ ] **Step 1: `README.md`:** how to run it now (`OWNER_EMAIL=you@example.com pnpm start`, with the code printed in the terminal), and the settings: `OWNER_EMAIL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PORT`, `DB_PATH`.
- [ ] **Step 2: `CLAUDE.md`:** stage 2 built; the new files; after a Better Auth upgrade, a failing migration test means a new numbered migration is needed. Under "Going public", add: connect an email service in `server/mail.ts`; set which header carries the visitor's address behind the host's proxy; the privacy page must mention that network addresses are kept for up to a day for the limits; database copies made before a migration still hold deleted accounts, so remove old ones.
- [ ] **Step 3: Start from an old database.** Make one with the last stage 1 commit in a temporary folder, start the new version on it, sign in as the owner. Expected: the old words, steps and reports are there. Never use the real `data/progress.db` for this.
- [ ] **Step 4: Read through the whole flow in a browser** as a guest, a new person and the owner, with the keyboard only once.
- [ ] **Step 5: Run everything one last time**, and check `git diff` for email addresses, codes and keys. Expected: all green, none found.
- [ ] **Step 6: Commit** "Describe accounts in the documents".

## What only the user can do

- **For this stage: nothing to sign up for.** Codes appear in the terminal. Choose the address to use as `OWNER_EMAIL`.
- **When going public:** buy a domain, open an account with an email service, prove to it that the domain is theirs, and put its key on the server. Claude doesn't create accounts or handle keys.

**Recommended email service: Lettermint (my call, decided when going public).** Its own pricing page says 300 emails a month free, no payment card, a REST API, and data stored only in the EU, which keeps the privacy page simple. Resend allows far more for free (3,000 a month, 100 a day), but its documents say account data and logs are stored in the United States. Scaleway is another European option, but its pages couldn't be read automatically, so its terms are unchecked. Prices were read on 27 December 2026; check again before choosing. Only `server/mail.ts` depends on the choice.
