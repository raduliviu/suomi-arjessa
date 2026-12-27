# From prototype to real site: structure and accounts

Status: approved on 27 December 2026.

Lines marked **(my call)** are Claude's proposals, not things you asked for. Change any of them.

## Why

The app works for one person with one chapter, and it feels like a quick prototype. The goal is a site that other people could really use: a clear place for every chapter, pages with their own addresses, and a private account for each person instead of one shared passcode.

It is still a pet project built for fun. "Real" means the foundations are right, not that it needs marketing or growth features.

## What you decided

- Better Auth for accounts, not Clerk or something home-made.
- TanStack Router for the pages and addresses, used the way its docs recommend.
- Vite+ as the one tool for running, building, testing, linting and formatting, instead of Biome.
- Keep the current app and grow it. Next.js is more than this app needs.
- People can try the café before signing up.
- The page structure and look shown in the mockups, saved in `2026-12-27-real-site-mockups.html` beside this file. Where they differ, this document is right.

## What this covers

Two stages, each usable by itself. Each gets its own plan.

1. **Structure:** addresses, menu, new pages, progress stored per chapter, guest use.
2. **Accounts:** email-code sign-in, separate progress for each person, taking guest progress along, deleting your data.

**Later, with their own designs:** chapter 1 "Hello!", then going public (hosting, email service, privacy page, recorded audio, a Finnish speaker's check). Nobody outside should be invited before that check and chapter 1 are done.

**Not included:** Google sign-in, passkeys, changing your email address, search in Words, statistics, reminders, social features, payments, an AI barista.

**What would make this a failure:** streaks or guilt creeping in; a sign-up wall before the first lesson; lost progress; one person seeing another's data; the lessons themselves changing.

## Pages

| Address | Page | Who |
|---|---|---|
| `/` | Welcome | everyone; signed-in people go straight to Today |
| `/today` | Today | everyone |
| `/path` | Path | everyone |
| `/chapters/cafe` | Chapter | everyone |
| `/chapters/cafe/phrases` | One step; same pattern for all seven | everyone |
| `/words` | Words | everyone |
| `/words/review` | Review | everyone |
| `/settings` | Settings | everyone; account parts only when signed in |
| `/sign-in` | Sign in | guests |
| `/reports` | Finnish to check | the owner only; everyone else gets "not found" |

An unknown address shows a "not found" page with a link to Today. A chapter that isn't built yet counts as unknown.

**Welcome.** The café picture, "Learn Finnish for everyday moments", one sentence about how it works, "Try the café", "No account needed", a "Sign in" link, and the note that the Finnish hasn't been checked by a Finnish speaker. "Try the café" opens Listen in. A guest who already has progress sees "Continue" instead, which opens Today.

**Today.** One main card: the next step, with "Continue at 9 of 32" where that applies. Below it, "Review 6 words" with "Ready when you are", shown only when words are due. On phones, a settings button sits at the top right **(my call: the mockup had no way to reach Settings on a phone)**.

- The next step is the first unfinished one in the chapter used most recently. If that chapter is finished, it is the first unfinished step in the earliest built chapter that isn't.
- When everything built is finished: say so warmly, and offer the role-play again.
- "Keep your progress" appears for guests once they have any progress. It is never a pop-up.

**Path.** All 12 chapters under three stages, with the names and "you can then" descriptions from `docs/a1-curriculum.md`. Built chapters show "1 of 7". The others show "Coming" and can't be opened. Later stages are shown as one line, such as "4 chapters, coming later", until one of their chapters is built.

**Chapter.** The picture, the Finnish and English titles, the seven steps, what you can do by the end, and the mission. The next step is highlighted. No step is locked.

**Step.** No menu. An X at the top returns to the chapter, beside the progress. The exercises stay as they are.

- Phrases and Pattern remember your place. Listen in, Ear, Role-play and Quick round are short and start again **(my call: earlier I said leaving never loses your place, which was too broad. Today only Phrases remembers.)**
- On wide screens, the role-play keeps the order and menu beside the conversation.

**Words.** A review card when words are due, with a rough time (20 seconds a word, rounded up to a minute). Below it, words you have practised, grouped by chapter, each with meaning, sound, everyday form and note. A word counts as practised once it has been answered at least once. When there are none, the page says so and links to Today.

**Settings.** Voice, with the sample. Signed in: your email, sign out, sign out everywhere, download my data, delete my account. Guest: "Save with email" and "Clear progress on this device", which asks first. The voice menu also stays in Listen in and Ear, where it matters.

**Reports.** The list behind "This looks wrong": text, note, page and date, with "Remove".

## Look and layout

- Keep the current colours, typeface, dark mode and drawn café. The design tool's puffy, toy-like suggestion was rejected because it suits children, not adults.
- Menu: Today, Path, Words. Along the bottom below 1024 px, down the side from 1024 px, where Settings joins it.
- Reading text stays within about 65 characters a line. Wide screens use the room for a second column, not longer lines.
- Each future chapter gets its own drawn scene.
- One main button on each screen. Icons are drawn line icons with text labels, never emoji.
- Must hold: 4.5:1 text contrast in both themes, 44 px touch targets, full keyboard use, visible focus, no meaning by colour alone, respect for reduced motion, nothing hidden behind the bottom menu.
- When the page changes, its title changes and focus moves to the main content. Back and forward work and restore the scroll position.

## Foundations

Done at the start of stage 1, before the new pages, so every page is built on them.

**Vite+.** Tried on a throwaway copy on 27 December 2026 with version 1.12.0 and Node 24: the unit tests, build, both browser checks and a small TanStack Router build all passed.

- Migrate with `vp migrate`, using the copy installed in the project. Nobody needs a global `vp`.
- **Remove the `minimumReleaseAgeExclude` list the migration adds.** It silently exempts Vite+ and its tools from the 3-day rule. Installing works without it. Check for it again after every Vite+ upgrade.
- Keep the current code style: single quotes, no semicolons. The migration otherwise reformats the files it touches.
- `engines.node` becomes `^24.11.0 || >=26.0.0`, which is what Vite+ supports. Node 25 is left out.
- `pnpm check` runs formatting, linting and type checks. The first lint run gives warnings but no errors. Fix or switch off each kind on purpose, so that a warning means something.
- Reformatting the existing code is its own commit.

**Checks on every push.** GitHub Actions runs `pnpm check`, the unit tests, the build and the browser tests on Node 24, with plain pnpm and the committed lockfile **(my call)**. It reports problems after a push to `main`; it doesn't block the push.

**Browser tests** move to Playwright's own test runner, as small separate tests that can run at the same time, each with its own server port and database. They cover everything the two current scripts cover.

**API.** Zod checks everything the server receives. The app calls the server through Hono's typed client, so a mismatch fails the type check.

**Database.** Proper tables instead of one general one, changed only through small numbered SQL files that run at startup, each once. No ORM. SQLite needs one server with a permanent disk, which rules out typical serverless hosting.

**Styles.** Shared colours, sizes and spacing in one file, plus a CSS Module beside each component. Converted page by page as pages are built.

**No component library (my call).** shadcn/ui would bring Tailwind and a look to undo, while most screens here are the app's own. Use the browser's own dialog and form fields. If one hard component is needed later, add a single unstyled one.

## Routing

Follow TanStack Router's own conventions. Where this section and its current docs disagree, the docs win.

- **File-based routes** in `src/routes/`, using `@tanstack/router-plugin` in Vite, placed before the React plugin.

```
src/routes/
  __root.tsx                          shared frame, not-found page, save notices
  index.tsx                           /
  sign-in.tsx                         /sign-in
  _menu.tsx                           layout with the menu, adds nothing to the address
  _menu/today.tsx                     /today
  _menu/path.tsx                      /path
  _menu/words.tsx                     /words
  _menu/chapters.$chapterId.tsx       /chapters/cafe
  _menu/settings.tsx                  /settings
  _menu/reports.tsx                   /reports
  chapters.$chapterId.$stepId.tsx     /chapters/cafe/phrases, no menu
  words.review.tsx                    /words/review, no menu
```

- **Links and navigation** use the router's typed `Link` and `useNavigate`. The hand-made `go()` and `Screen` type go away.
- **Who is signed in** and the progress store are passed through typed router context.
- **Redirects and access** happen in `beforeLoad`, before a page shows: signed-in people leave `/` and `/sign-in`, and non-owners get "not found" at `/reports`. This is only for navigation. The server still checks every request itself.
- **Unknown chapters and steps** throw `notFound()`, so they show the not-found page.
- **Where to return after sign-in** is a validated search parameter on `/sign-in`.
- **Each page's code loads when needed**, through automatic code splitting. The single-file preview turns this off, because it folds everything into one script.
- `src/routeTree.gen.ts` is generated: never edited by hand, left out of formatting, but committed, because the type check runs before the build **(my call)**.
- Progress stays in the existing store. No extra data-loading library is needed for one small request **(my call)**.

## Chapters

- Screens receive a chapter instead of importing the café. A single list holds all 12, each either built or only named.
- The café's own parts, which are the barista logic and the number counter in Pattern, belong to the café chapter. Chapter 1 will bring its own. The shared shape for those is settled in chapter 1's design, not guessed now.
- Step ids live in one shared place, used by both the app and the server. This removes the copy in `server/app.ts`.
- Word ids stay as they are and must be unique across all chapters. A test checks this.
- Review and the due count include every built chapter, and ignore ids that no longer match a word.

## Guests

- A guest's progress is kept **in their browser** **(my call)**. Better Auth's guest accounts would store data on the server for every passer-by, most of whom never return. The browser version also already half exists for the preview.
- The cost: it stays on one device, and some browsers clear it. Safari may do so after about a week without a visit. The card therefore says: "It's only in this browser for now, and may be cleared. Add your email to save it."
- If the browser blocks storage, lessons still work and the card says that progress can't be kept here.

## Accounts

**Signing in.** Type your email, then the six-digit code. The same screens serve new and returning people. The first successful code creates the account.

- Only an email address is collected. No name, no password.
- Codes last 5 minutes, allow 3 tries, and are stored hashed. A new code replaces the old one.
- A new code can be requested after 60 seconds, at most 5 an hour per email address. There is also a limit per network address. These counts survive a restart.
- The email step says the same thing whether or not an account exists.
- The code box accepts pasting and the phone's automatic code filling.
- Clear messages for: wrong code, expired code, too many tries, email could not be sent, no connection.
- You stay signed in for 90 days, renewed as you use the app.
- After signing in, you return to the page you came from, or Today. Only addresses inside the app are accepted.

**Taking guest progress along.** Straight after sign-in, the browser sends its guest progress and the server combines it with whatever the account has:

- A step is done if it is done on either side. Otherwise the further position wins.
- For each word, the side reviewed most recently wins. If equal, the one with more reviews.
- It all succeeds or nothing changes, and sending it twice does no harm.
- The browser's copy is removed only after the server confirms. If it fails, the person is told and it is retried.

**Signing out.** Finish saving first; if that isn't possible, say what would be lost and ask. Afterwards, nothing from the account stays in the browser.

**Unsaved changes** **(my call)**. As today, changes waiting to be sent are held in memory and retried, not stored in the browser. Closing the page with changes waiting triggers the browser's own warning. If a session ends, the lesson stops at the sign-in page; waiting changes are sent if the same person signs back in there, and dropped if someone else does. Losing a few answers in a rare case is better than leaving one person's data on a shared computer.

**Deleting an account.** Ask for a fresh email code, then remove the account, sessions and all progress at once. This can't be undone, and the page says so.

**Downloading data.** One JSON file with the email, words and steps.

**The owner.** Set with `OWNER_EMAIL` on the server, never in the code. It opens Reports.

## Data and server

- Each word and step row belongs to one person, and deleting the person removes them. Steps are also stored per chapter, with the time they last changed.
- Every request for progress takes the person from the session, never from the request itself.
- The server checks what it receives: known chapter, step and word ids only, and a word record with the expected fields.
- Requests that change data must come from the site itself.
- Reports go to the owner, from guests too, with a limit per network address. They hold no user id **(my call)**, so there is nothing personal in them unless someone types it. The form says: "This is sent to the person who runs the site."
- Any address that isn't an API route or a real file returns the app, so refreshing a lesson works. A missing file is still "not found".

**Existing progress.** The database on your Mac has no saved words or steps right now. In case you use the app before this is finished: stage 1 moves old steps into the café chapter. In stage 2, the first sign-in by the owner takes over the old words and steps, and the old "to check" list becomes reports. The database file is copied before either change.

**Emails.** Sending sits behind one small function. On your own computer, the code is printed in the terminal, so no email service is needed yet. In production, the server refuses to start without one. The service is chosen when going public.

## Between the stages

After stage 1, guests can use every lesson. These parts wait for stage 2 **(my calls)**:

- **Sign in** still opens the passcode form, which reads and saves the shared progress as today. Guest progress in that browser is left alone, not combined, and is there again after signing out. Stage 1 adds a sign-out button for this. In stage 2, `APP_PASSCODE` disappears.
- **Saving by email** doesn't exist yet, so nothing offers it. Until then the guest card only says that progress is kept in this browser and may be cleared.
- **"This looks wrong"** is hidden for guests, because there is nowhere to send it. With the passcode it works as today, and `/reports` shows that list. Guests get "not found" there.

## Approaches

**Building it**

1. **Grow the current app** (picked). Keep React, Vite, Hono and SQLite; add TanStack Router and Better Auth. The lessons and tests carry over.
2. **Move to a full framework such as Next.js.** Built-in routing and faster public pages, but it means rewriting a working server for one public page that matters.
3. **Restyle only.** Fastest, but the back button, shared progress and single-chapter limits all stay.

You agreed that Next.js is overkill here.

**Accounts**

1. **Better Auth** (you picked this). Accounts sit in our own database. We maintain it and need an email service.
2. **Clerk's free plan.** Quickest, but sign-in lasts only 7 days and people's data is split between two systems.
3. **Our own.** No dependency, but easy to get security wrong.

## Known risks

- Better Auth documents support for Node's built-in SQLite, but not whether its table setup works with it. Stage 2 starts by testing that. The fallback is the `better-sqlite3` package, which it recommends.
- Better Auth may record a network address and browser name for each session. Turn that off if possible; otherwise the privacy page must say so.
- Packages must be at least 3 days old, so the newest version may be refused.
- The preview build opens as a single file, without a server. Addresses there use the router's hash history, such as `#/today`. A trial build with code splitting off gave one script, as needed. Opening it in a browser from a file is still to be checked.

## Left to the builder

File layout outside `src/routes/`, table details, component names, and exact wording that isn't quoted here. Wording stays plain and never guilts.

## Done when

**Stage 1**

- Every page above opens from its address for the people allowed to see it, survives a refresh, and works with back and forward.
- A guest can go from Welcome through the whole café, close the browser, and continue.
- It looks right at 375, 768 and 1280 px, in light and dark.
- The existing tests pass, with the browser walkthrough updated.
- `pnpm check` is clean, and GitHub Actions is green.
- The 3-day rule has no exceptions.

**Stage 2**

- A guest's progress is there after signing in, including into an account that already has some.
- Tests show that two people can't read or change each other's progress.
- Tests cover wrong, expired and over-used codes, and the request limits.
- Deleting an account leaves no rows behind.
- `README.md` and `CLAUDE.md` describe the new setup.
