# Real site, stage 1: foundations and structure. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the one-chapter app into a site with its own pages, a menu, progress stored per chapter, and guests who can try the café without signing in.

**Architecture:** Tools and storage come first (Tasks 1-4), then the logic without screens (Tasks 5-6), then the pages (Tasks 7-10). The React app uses TanStack Router with file-based routes. Progress goes through one `Store` interface with two versions: the browser for guests, the Hono server for the passcode holder.

**Tech Stack:** Vite+ 1.12, React 19, TanStack Router, Hono, Zod, `node:sqlite`, ts-fsrs, Playwright Test, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-27-real-site-design.md`. Layouts: `2026-12-27-real-site-mockups.html` beside it. Where they differ, the spec wins.

## Global Constraints

- Node `^24.11.0 || >=26.0.0`. pnpm only, never npm.
- Packages must be at least 3 days old. **No `minimumReleaseAgeExclude`, ever.** If a version is refused, use an older one.
- Code style: single quotes, no semicolons.
- Lesson text and Finnish stay exactly as they are. Never write new Finnish.
- Word ids are saved in people's progress: never rename or remove one.
- No streaks, guilt, scores or statistics. Wording is plain.
- "The Finnish here has not yet been checked by a Finnish speaker" stays visible, on Welcome and on the chapter page.
- 4.5:1 text contrast in light and dark, 44 px touch targets, visible focus, full keyboard use, reduced motion respected, no emoji.
- The menu is at the bottom below 1024 px and at the side from 1024 px. Text stays within about 65 characters a line.
- Not in this stage: email sign-in, "Save with email", combining guest progress, guest reports.
- Commit straight to `main`, with `git -c user.name=Claude -c user.email=noreply@anthropic.com commit` and the co-author line, because the repository is public. Add files by name. Push only when the user says so.

## Review Focus

1. A guest has the site open in two tabs: work in one must not erase work in the other. *(Task 5)*
2. The browser's saved guest progress is damaged or from an unknown version: the app starts fresh and doesn't crash. *(Task 5)*
3. A saved word no longer exists in any chapter: the due count and the review agree, and never show "Review 1 word" with nothing in it. *(Task 6)*
4. `/sign-in?redirect=https://evil.example` or `//evil.example`: sign-in leads to Today, never off the site. *(Task 7)*
5. Someone opens `/chapters/cafe/roleplay` first, or `/chapters/hello`: the first works, the second shows "not found". *(Task 7)*

## Files

```
.github/workflows/check.yml      checks on every push
playwright.config.ts
content/steps.ts                 step ids, shared by app and server
content/chapters.ts              the 12 chapters, built or only named
server/migrations/001-*.sql      database changes
server/migrate.ts                runs them once each
server/db.ts, schemas.ts, app.ts, main.ts
src/App.tsx, main.tsx, router.tsx
src/routes/                      one file per page, as listed in the spec
src/chapters/cafe/               barista logic and screen, counter, scene
src/chapters/index.ts            finds a chapter's own parts by id
src/components/                  menu, icons, shared parts
src/screens/                     the lesson steps, given a chapter
src/lib/store/                   types, guest.ts, server.ts
src/lib/progress.ts              what's next, what's due, what's practised
src/styles/tokens.css, base.css  plus a CSS Module beside each component
tests/*.test.ts                  logic and server
tests/browser/*.spec.ts          Playwright
```

---

### Task 1: Vite+ and checks on every push

**Files:** Modify `package.json`, `pnpm-workspace.yaml`, `vite.config.ts`, `tests/*.test.ts`, `CLAUDE.md`, `README.md`. Create `.github/workflows/check.yml`.

**Produces:** scripts `dev`, `build`, `build:preview`, `start`, `test`, `check`.

- [ ] **Step 1:** `pnpm add -D vite-plus@1.12.0`, then `pnpm exec vp migrate --no-interactive`.
- [ ] **Step 2:** Delete the whole `minimumReleaseAgeExclude` list the migration added to `pnpm-workspace.yaml`. Set `engines.node` to `^24.11.0 || >=26.0.0`. Add the script `"check": "vp check"`.
- [ ] **Step 3:** In `vite.config.ts` set:

```ts
fmt: { singleQuote: true, semi: false, printWidth: 120, ignorePatterns: ['src/routeTree.gen.ts', 'docs/**'] },
lint: { options: { typeAware: true, typeCheck: true }, ignorePatterns: ['src/routeTree.gen.ts'] },
test: { include: ['tests/*.test.ts'] },
```

- [ ] **Step 4:** Run `pnpm install && pnpm test && pnpm run build`. Expected: "Lockfile passes supply-chain policies", 38 tests pass, build succeeds. Commit: "Move to Vite+".
- [ ] **Step 5:** Run `pnpm exec vp fmt`, check that `git diff -w --stat` touches no lesson text, run the tests, and commit by itself: "Format the code".
- [ ] **Step 6:** Run `pnpm check`. For `unbound-method`, write the callbacks in our interfaces as properties (`go: (s: Screen) => void`), which fixes the cause. Fix every other warning, or switch its rule off with a one-line reason. Expected: no warnings.
- [ ] **Step 7:** Add `.github/workflows/check.yml`: on push and pull request, Node 24, `pnpm/action-setup` (it reads the version from `package.json`), `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm test`, `pnpm run build`. Give it `permissions: contents: read`, and pin each action to a full commit id.
- [ ] **Step 8:** Update the commands in `CLAUDE.md` and `README.md`. Add to `CLAUDE.md`: "After every Vite+ upgrade, check that it hasn't added `minimumReleaseAgeExclude` again." Commit: "Check the code on every push".

The workflow can only be proven after a push. This repository uses SHA-256, so the first run must show that the checkout step works.

### Task 2: Browser tests in Playwright's runner

**Files:** Create `playwright.config.ts`, `tests/browser/fixtures.ts`, `tests/browser/{lessons,saving,review,layout,voices}.spec.ts`. Delete `tests/e2e.mjs`, `tests/voices.mjs`. Modify `server/main.ts`, `package.json`, the workflow.

**Before starting:** the matching test browser must be downloaded with `pnpm exec playwright install chromium`. Ask the user first.

**Produces:** `test` and `expect` from `fixtures.ts`, with fixtures `site: { url: string }` (its own server and empty database for each test) and `learner: Page` (signed in, phone size, no Finnish voices). Helpers `tap(page, name)`, `answer(page, text)`, `playPhrases(page)`.

- [ ] **Step 1:** `pnpm add -D @playwright/test`, at the same version as `playwright`, then remove `playwright`. Scripts: `"test:browser": "playwright test"`.
- [ ] **Step 2:** In `server/main.ts`, print the port the server really got, so tests can use `PORT=0` and never collide.
- [ ] **Step 3:** Move every check from the two old scripts into these tests, keeping the same Finnish answers:
  - `lessons`: `listen in shows text after the first answer` · `phrases, from first card to last` · `pattern accepts missing dots as almost` · `the barista repeats, corrects and gives tips` · `quick round, twice` · `the mission can be ticked`
  - `saving`: `a wrong passcode is refused` · `phrases resume after a reload` · `a dropped connection is reported, then recovers`
  - `review`: `a missed word is due on another device`
  - `layout`: `no sideways scroll at 360 px` · `dark mode renders without errors`
  - `voices`: `only Finnish voices are offered, and the choice is kept` · `text stays hidden while listening` · `ear training, 8 of 8` · `the barista speaks with the chosen voice` · `one voice shows no menu`
- [ ] **Step 4:** Every test fails on an uncaught page error.
- [ ] **Step 5:** Run `pnpm run build && pnpm run build:preview && pnpm test:browser`. Expected: 17 pass, in parallel, twice in a row.
- [ ] **Step 6:** Add the browser tests to the workflow, update `CLAUDE.md`, commit: "Split the browser checks into separate tests".

### Task 3: Database with numbered changes

**Files:** Create `server/migrate.ts`, `server/migrations/001-progress-per-chapter.sql`, `tests/db.test.ts`. Modify `server/db.ts`.

**Produces:**

```ts
// migrate.ts
export function migrate(db: DatabaseSync, path: string): string[]   // names it ran
// db.ts
export const SHARED = 'shared'   // the passcode holder, until stage 2 brings real users
export interface StepRow { done: boolean; position: number; updatedAt: string }
openDb(path: string): {
  state(userId: string): { cards: Record<string, unknown>; steps: Record<string, Record<string, StepRow>>; flags: Flag[] }
  saveCard(userId: string, wordId: string, card: unknown): void
  saveStep(userId: string, chapterId: string, stepId: string, step: { done: boolean; position: number }, now: Date): void
  addFlag(userId: string, flag: Flag): void
  removeFlag(userId: string, id: string): void
}
```

Tables: `cards(user_id, word_id, json)`, `steps(user_id, chapter_id, step_id, done, position, updated_at)`, `flags(user_id, id, text, note, created_at)`, each with a primary key that starts with `user_id`. `migrations(name, applied_at)` records what has run.

- [ ] **Step 1: Failing tests** in `tests/db.test.ts`, using real files in a temporary folder:
  - `old progress moves into the café chapter`: build the old `items` table by hand with card `kahvi`, step `phrases` `{ done: false, position: 8 }` and one flag. After `openDb`, `state('shared')` has `steps.cafe.phrases.position === 8`, the card and the flag.
  - `the old file is copied first`: `progress.db.before-001` exists beside it and still has the `items` table.
  - `opening twice changes nothing`: the second open runs no migrations and makes no new copy.
  - `a new database needs no copy`.
  - `people are kept apart`: a card saved for `a` isn't in `state('b')`.
  - `a failed change leaves the database as it was`.
- [ ] **Step 2:** Run `pnpm test tests/db.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Each file runs in one transaction, together with its row in `migrations`. The copy uses `VACUUM INTO`, only for a file that already has tables. `001` starts with `CREATE TABLE IF NOT EXISTS items ...`, copies with `json_extract`, then drops `items`.
- [ ] **Step 4:** Tests pass. Commit: "Store progress per chapter".

### Task 4: Shared chapter list and a checked, typed API

**Files:** Create `content/steps.ts`, `content/chapters.ts`, `server/schemas.ts`. Modify `content/types.ts`, `content/cafe.ts`, `server/app.ts`, `server/main.ts`, `src/steps.ts`, `src/lib/store.ts`, `tests/server.test.ts`, `tests/content.test.ts`.

**Consumes:** `openDb` from Task 3.

**Produces:**

```ts
// content/steps.ts
export const STEP_IDS = ['listen', 'phrases', 'pattern', 'ear', 'roleplay', 'quick', 'mission'] as const
export type StepId = (typeof STEP_IDS)[number]
// content/chapters.ts
export interface ChapterEntry { id: string; number: number; stage: 1 | 2 | 3; title: string; canDo: string; chapter?: Chapter }
export const stages: { number: 1 | 2 | 3; name: string }[]
export const chapters: ChapterEntry[]
export const builtChapters: Chapter[]
export const findChapter: (id: string) => Chapter | undefined
export const findWord: (id: string) => { word: Word; chapter: Chapter } | undefined
// server/app.ts
export function createApp(o: { db: Db; passcode: string; secure?: boolean; dist?: string })
export type Api = ReturnType<typeof createApp>
```

- Stage names: "First contact", "Daily life", "Getting by". Chapter titles and `canDo` come from the table in `docs/a1-curriculum.md`. Ids in order: `hello, cafe, family, home, day, food, town, weather, doctor, plans, work, services`.
- `Chapter` gains `outcome: string`. The café's: "Order a drink and a bun, understand what staff ask you, and pay."
- Routes: `POST /api/login`, `POST /api/logout`, `GET /api/state`, `PUT /api/cards/:wordId`, `PUT /api/chapters/:chapterId/steps/:stepId`, `POST /api/flags`, `DELETE /api/flags/:id`.

- [ ] **Step 1: Failing tests.** Content: there are 12 chapters with unique ids, and word ids are unique across all built chapters. Server, beside the existing ones:
  - `unknown chapter, step or word is 400`: `/api/chapters/hello/steps/listen`, `/api/chapters/cafe/steps/dance`, `/api/cards/nope`.
  - `a card with a missing or wrong field is 400`; a real card from `grade()` is 204 and comes back equal.
  - `a position below 0, above 1000 or not whole is 400`.
  - `another site can't change anything`: a `PUT` with `origin: https://evil.example` and a form content type is 403.
  - `signing out ends the session`: the cookie is cleared.
  - `any page address returns the app`: `/chapters/cafe/phrases` gives `index.html`; `/assets/missing.js` and `/api/nope` are 404.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** `pnpm add zod`. Implement with Zod schemas, chained Hono routes so `Api` carries their types, and `hono/csrf`. The card schema covers exactly the fields of ts-fsrs's `Card`. The server sets `updatedAt`. Remove the `STEPS` list from `server/app.ts`.
- [ ] **Step 4:** Point the current store at the new routes through `hc<Api>('/')`, always using chapter `cafe` for now, so the app keeps working.
- [ ] **Step 5:** `pnpm check && pnpm test && pnpm run build && pnpm test:browser` pass. Commit: "Check and type everything sent to the server".

### Task 5: Two stores, guest and passcode

**Files:** Create `src/lib/store/{types,guest,server}.ts`, `tests/store.test.ts`. Delete `src/lib/store.ts`.

**Produces:**

```ts
export interface StepState { done: boolean; position: number; updatedAt: string }
export interface AppState { cards: Record<string, Card>; steps: Record<string, Partial<Record<StepId, StepState>>>; flags: Flag[] }
export interface Store {
  kind: 'guest' | 'account'
  /** False when this browser refuses to keep anything. */
  keeps: boolean
  /** undefined means not signed in. */
  load: () => Promise<AppState | undefined>
  saveCard: (wordId: string, card: Card) => void
  saveStep: (chapterId: string, stepId: StepId, step: { done: boolean; position: number }) => void
  addFlag: (flag: Flag) => void
  removeFlag: (id: string) => void
  /** Changes not yet confirmed. */
  pending: () => number
  /** Tries to send everything now. True when nothing is left. */
  flush: () => Promise<boolean>
  onStatus: (listener: (s: 'ok' | 'retrying' | 'locked') => void) => void
}
export function guestStore(storage: Storage | undefined, now?: () => Date): Store & { clear: () => void }
export function serverStore(retryMs?: number): Store
export function login(passcode: string): Promise<string | undefined>   // an error message, or undefined
export function logout(): Promise<void>
```

The guest key is `suomi-guest`, holding `{ version: 1, cards, steps }`. Guests have no flags. The old preview key is left alone and not read.

- [ ] **Step 1: Failing tests** with a small in-memory `Storage`:
  - `a guest's progress comes back, with real dates`
  - `two tabs keep each other's work`: two stores on one storage save different words and steps; a third loads all of them.
  - `damaged or unknown saved data starts fresh`: `'{oops'`, `'null'`, `'{"version":99}'`.
  - `blocked storage`: `setItem` throws, so `keeps` is false and saving doesn't throw.
  - `clear removes everything`
  - `the server store resends after a failure and pending falls to 0` (stand-in `fetch`)
  - `a 401 reports locked and keeps the change waiting`
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Each guest save reads what is stored, changes one item, and writes it back. Keep the existing rule that only the newest write per item is sent.
- [ ] **Step 4:** Connect `App.tsx`: use the server store when `load()` gives a state; the preview always uses the guest store. Everyone else still sees the passcode page until Task 7. All tests pass. Commit: "Keep guest progress in the browser".

### Task 6: What's next, what's due, what's practised

**Files:** Create `src/lib/progress.ts`, `tests/progress.test.ts`. Modify `src/lib/review.ts` users.

**Produces:**

```ts
export function nextStep(state: AppState, built?: Chapter[]): { chapter: Chapter; stepId: StepId } | undefined
export function doneCount(state: AppState, chapterId: string): number
export function hasProgress(state: AppState): boolean
export function dueWords(state: AppState, now: Date): string[]
export function practised(state: AppState): { chapter: Chapter; words: Word[] }[]
export function reviewMinutes(count: number): number
```

- [ ] **Step 1: Failing tests:**
  - `nobody has started`: next is `cafe` / `listen`, and `hasProgress` is false.
  - `continues the chapter used last`: with two made-up chapters, the one with the newest `updatedAt` wins, even if it comes later in the path.
  - `a finished chapter hands over to the earliest unfinished one`; `everything finished` gives `undefined`.
  - `steps done out of order`: next is still the first unfinished one.
  - `words that no longer exist are never due`: a due card `ghost` is left out of `dueWords`.
  - `practised lists only answered words, in chapter order`, and includes older words such as `maito` when they have a card.
  - `reviewMinutes`: 1 → 1, 3 → 1, 4 → 2, 6 → 2.
- [ ] **Step 2:** Run them. Expected: FAIL. Implement, run again, PASS.
- [ ] **Step 3:** Home and Review both use `dueWords`. Commit: "Work out the next step across chapters".

### Task 7: Pages with their own addresses

**Files:** Create `src/router.tsx`, `src/routes/{__root,index,sign-in,_menu,words.review,chapters.$chapterId.$stepId}.tsx`, `src/routes/_menu/{today,path,words,settings,reports,chapters.$chapterId}.tsx`, `src/chapters/index.ts`, `src/chapters/cafe/*`, `src/lib/return-to.ts`, `tests/return-to.test.ts`, `tests/browser/addresses.spec.ts`. Modify `src/App.tsx`, `src/main.tsx`, `vite.config.ts`, all of `src/screens/`. Delete `src/lib/context.ts`.

**Consumes:** `findChapter`, both stores, `progress.ts`.

**Produces:**

```ts
// router.tsx
export interface RouterContext { signedIn: boolean; isOwner: boolean }   // stage 1: isOwner === signedIn
// src/lib/progress-context.ts
export interface Progress {
  state: AppState; kind: Store['kind']; keeps: boolean
  gradeWord: (wordId: string, result: Result) => void
  setStep: (chapterId: string, stepId: StepId, step: { done: boolean; position: number }) => void
  flag: (text: string, note: string) => void
  unflag: (id: string) => void
  signIn: (passcode: string) => Promise<string | undefined>
  signOut: () => Promise<void>
  clearGuest: () => void
}
export const useProgress: () => Progress
// src/chapters/index.ts
export interface ChapterParts { Scene: ComponentType; PatternPractice: ComponentType; RolePlay: ComponentType<{ chapter: Chapter }> }
export const partsOf: (chapterId: string) => ChapterParts
// src/lib/return-to.ts
export const returnTo: (value: unknown) => string
```

- [ ] **Step 1: Failing unit test** for `returnTo`: `/words` and `/chapters/cafe/phrases` stay; `undefined`, `https://evil.example`, `//evil.example`, `/\evil.example`, `/sign-in` and `42` all become `/today`.
- [ ] **Step 2:** `pnpm add @tanstack/react-router` and `pnpm add -D @tanstack/router-plugin`. Add `tanstackRouter({ target: 'react', autoCodeSplitting: mode !== 'demo' })` before `react()`. The preview uses `createHashHistory()`. Commit `src/routeTree.gen.ts`.
- [ ] **Step 3:** Move the café's own parts into `src/chapters/cafe/`: `barista.ts` and its screen, the counter with the ending rules from `Pattern.tsx`, and the drawing from `Home.tsx`. Lesson screens take `{ chapter: Chapter }` and import no chapter themselves.
- [ ] **Step 4:** Build the routes. New pages can be plain for now, with only a heading; the chapter page is today's home screen. Every page sets a title such as "Phrases · At the café · Suomi arjessa". Links use the typed `Link`. Delete `go()` and `Screen`. Key the step page by chapter and step, so nothing carries over between steps.
- [ ] **Step 5:** `App.tsx` picks the store, holds the state, and passes `RouterContext`. Someone without a session is a guest, not locked out. When a session ends partway, go to `/sign-in` with the current address, keep the waiting changes, and send them after sign-in. Warn before closing the page while `pending() > 0`.
- [ ] **Step 6:** On navigation: stop any speech, restore scroll, and move focus to `<main>`, unless something inside it already has focus.
- [ ] **Step 7: Browser tests** in `addresses.spec.ts`:
  - `every page opens from its address and survives a reload`
  - `back and forward move between pages`
  - `a guest can open any step directly`
  - `unknown chapters, steps and pages say not found, with a link to Today`: `/chapters/hello`, `/chapters/cafe/dance`, `/nope`
  - `signing in returns to the page you came from`, and `a foreign return address leads to Today`
  - `/reports is not found for a guest, and works with the passcode`
  - `a session that ends mid-lesson loses nothing`: clear the cookie, answer, sign in, reload, and the answer is saved.
  - `guest progress is untouched by signing in and out`
  - `the page title changes, and focus moves to the page`
  - `the preview file works from disk`: open `#/words` and reload.
- [ ] **Step 8:** Update the other browser tests to the new addresses. All checks pass. Commit: "Give every page its own address".

### Task 8: Welcome, Today, Path and the menu

**Files:** Create `src/components/{Menu,icons,Card}.tsx` with CSS Modules, `src/styles/{tokens,base}.css`, `tests/browser/pages.spec.ts`. Modify the matching routes and the chapter page. Move the colours out of `src/styles.css`.

**Consumes:** `nextStep`, `doneCount`, `dueWords`, `hasProgress`, `partsOf`.

- [ ] **Step 1: Failing browser tests:**
  - `a new guest goes from Welcome into Listen in`, with "Try the café" and "No account needed" shown.
  - `a returning guest sees Continue, which opens Today`
  - `someone signed in goes straight from / to Today`
  - `Today offers the next step`: "Phrases" with "Continue at 9 of 32".
  - `Today shows review only when words are due`: "Review 1 word", "Ready when you are".
  - `Today, everything finished`: offers the role-play again and shows no "next".
  - `the guest card appears only with progress`: "Keep your progress" isn't there at first. Then: "It's only in this browser, and may be cleared." No mention of email. With blocked storage: "This browser can't keep your progress."
  - `Path shows 12 chapters honestly`: the café "1 of 7" is a link; "Hello!" says "Coming" and isn't a link; stage 2 is one line, "4 chapters, coming later".
  - `the menu marks the current page`, is at the bottom at 375 px and at the side at 1280 px, and is absent in a step, in review and at sign-in.
  - `nothing hides behind the bottom menu`: the last item on Path can be scrolled fully into view.
- [ ] **Step 2:** Build them to match the mockups, using the existing colours. The settings button sits at the top right of Today on phones and in the side menu on desktop. Unused parts of `Home.tsx` are deleted.
- [ ] **Step 3:** Look at each page at 375, 768 and 1280 px in light and dark. Fix what looks wrong. Commit: "Add Welcome, Today, Path and the menu".

### Task 9: Words, Settings and Reports

**Files:** Modify `src/routes/_menu/{words,settings,reports}.tsx`, `src/routes/words.review.tsx`. Create `src/components/WordList.tsx` with a CSS Module, `tests/browser/words-settings.spec.ts`.

**Consumes:** `practised`, `dueWords`, `reviewMinutes`, `Progress`.

- [ ] **Step 1: Failing browser tests:**
  - `Words is empty at first`, and links to Today.
  - `Words lists practised words by chapter`, with meaning, everyday form and note.
  - `the review card shows the count and time`: "1 to review", "About 1 minute".
  - `review clears a word, then returns to Words`
  - `a guest can clear progress, after a question`: cancel keeps it; confirm empties Words.
  - `signing out waits for unsaved changes`: offline with a change waiting, sign-out says it isn't saved and asks.
  - `the voice menu in Settings keeps its choice`
  - `"This looks wrong" shows for the passcode holder and not for guests`
  - `Reports lists text, note, page and date, and can remove one`
- [ ] **Step 2:** Build them. Questions use the browser's own `<dialog>`, with focus returning to the button. Flags gain `page: string`, which is the address, as a new column in `002-flag-page.sql` with an empty default, and in its Zod schema. In stage 1, Settings shows a guest "Clear progress on this device", and the passcode holder "Sign out".
- [ ] **Step 3:** All checks pass. Commit: "Add Words and Settings".

### Task 10: Lesson frame, wide screens and finishing up

**Files:** Create `src/components/StepFrame.tsx` with a CSS Module, `tests/browser/whole-cafe.spec.ts`. Modify `src/screens/*`, `src/chapters/cafe/Barista.tsx`, `CLAUDE.md`, `README.md`. Delete `src/styles.css`.

**Produces:** `StepFrame({ chapter, title, progress?, children }: { chapter: Chapter; title: string; progress?: { at: number; of: number }; children: ReactNode })`

- [ ] **Step 1: Failing browser tests:**
  - `X returns to the chapter`, with the label "Close and go back to At the café".
  - `Pattern remembers your place`: answer two, reload, and the third is showing. Its "Try it" part is what resumes, using `position` 1 to 4, with 0 as the start.
  - `the role-play keeps the order in view on wide screens`: at 1280 px, the order sits beside the conversation; at 375 px, above it.
  - `a guest finishes the whole café, closes the browser, and it is all still done`: from Welcome through all seven steps, then a new page on the same storage shows "7 of 7" on Path.
  - `the whole of Listen in and Phrases works with the keyboard alone`
- [ ] **Step 2:** Build the frame and use it in all seven steps and in review. Move the remaining styles into CSS Modules, then delete `src/styles.css`.
- [ ] **Step 3:** Check contrast in both themes for every colour pair in `tokens.css` with a small unit test, `tests/contrast.test.ts`, at 4.5:1. Check that every button in `layout.spec.ts` is at least 44 px high.
- [ ] **Step 4:** Look at every page and step at 375, 768 and 1280 px, light and dark, and with reduced motion. Compare with the mockups.
- [ ] **Step 5:** Rewrite the parts of `CLAUDE.md` that are now wrong: "Where things stand", "The code", "Commands". Say how to add a chapter: its content file, its parts in `src/chapters/`, and its entry in `content/chapters.ts`.
- [ ] **Step 6:** Run everything once more: `pnpm check && pnpm test && pnpm run build && pnpm run build:preview && pnpm test:browser`. Confirm that `pnpm-workspace.yaml` has no exceptions. Commit: "Finish the lesson pages".

After Task 10, ask the user whether to push, then check that the first GitHub Actions run is green.
