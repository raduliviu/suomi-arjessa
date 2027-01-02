# Suomi arjessa

A web app for one adult beginner learning everyday Finnish, from zero to about A1. The person using it is also the person building it, for fun. Explain things in plain language and teach a little Finnish along the way.

This repository is public. Never commit personal details, chat links, passcodes, API keys or anything in `data/`.

## Where things stand

Chapters 1 and 2 of 12, "Hello!" and "At the café", are built. The other chapters exist only by name, in `content/chapters.ts`, and as a plan in `docs/a1-curriculum.md`.

The app is becoming a real site for other people. The design is `docs/superpowers/specs/2026-12-27-real-site-design.md`.

- **Stage 1, structure: built.** Pages with their own addresses, a menu, progress per chapter, and guests who can use everything without signing in. A guest's progress stays in their browser.
- **Stage 2, accounts: built.** Sign-in with a six-digit code, using Better Auth. No email service is connected yet, so the code is printed in the terminal. Guest progress moves into the account at sign-in. The address in `OWNER_EMAIL` is the owner, who alone sees the reports of wrong Finnish.

**Sound is on hold**, since 2 January 2027. The browser's voices weren't good enough, and choosing better ones is a product decision for later. Until then the app teaches words and grammar through reading and writing. Don't add sound or recording back without asking. The old code is in Git, before commit `610f1ce`.

- The `ear` step is not shown. `SAVED_STEP_IDS` in `content/steps.ts` still has it, so progress in it is kept.
- Voices found when looking into it, none of them heard yet: ElevenLabs v4, Gemini Flash TTS and Azure for lines made once and stored, and Gemini Live for short conversations.

**Next: have a Finnish speaker check both chapters**, before chapter 3 and before inviting anyone. Every later chapter copies these two.

Ideas after that, in no fixed order. Ask which one before starting:

- **Chapter 3, "Family and people".** Add it the same way as chapter 1.
- **The Welcome page** still offers the café first. With chapter 1 built, it could start there.
- **Recorded audio**, when sound comes back. Made once and stored. Fade the end of each clip and add a little silence. Try one clip before making the rest.
- **Claude as the barista**, behind the same screen as the prepared lines. Needs an API key, kept on the server.
- **Going public:** hosting, a privacy page, backups. SQLite needs one server with a permanent disk. Also:
  - Connect an email service in `server/mail.ts`. Until then the server refuses to start with `NODE_ENV=production`.
  - Behind the host's proxy, set which header carries the visitor's address, in `clientAddress` in `server/app.ts`. Otherwise everyone shares one limit.
  - The privacy page must say that network addresses are kept for up to a day, to limit repeated requests.
  - The copies made before a database change (`progress.db.before-…`) still hold deleted accounts. Remove old ones.
- **Feedback on the café chapter** from actually using it. Every later chapter copies its flow, so change it early.

## How a chapter teaches

1. **Read along:** a conversation before any teaching
2. **Phrases:** groups of about four or five, whole phrases mixed with words, recalled straight after each group
3. **Pattern:** notice it, then a short rule, then a few tries. A chapter can have several small rules, each explained just before it is tried
4. **Role-play:** the centre of the chapter
5. **Quick round:** only phrases already taught, against your own time
6. **Mission:** do it in real life

Each chapter also brings a few grammar topics to look up, under `grammar` in its content. They are listed on the Grammar page and linked from the chapter. The pattern step shows the same rules as its topic, so write them once. Keep a topic short: a rule, then examples.

Decisions behind it:

- Words belong to a real situation. Random word lists are what this app exists to avoid.
- Don't teach sets of similar words together, such as all the numbers, months or colours. Spread them out.
- The partitive comes in small doses: phrases first, rules second.
- Standard Finnish is what the learner produces. Everyday speech is shown beside it, to recognise.
- In role-play, understand mistakes and repeat them back correctly. Save tips for the end, three at most.
- No streaks, guilt or pronunciation scores.
- Grammar rules come back in review like words do, each time with another sentence. They are the `drills` in a chapter: `lesson` sentences are used in the pattern step, `more` only in review. When a sentence has other right answers, list them too (`also` on a word, `answers` in a drill).
- Practice can add a word to review, but only review can clear it. Practice often shows the word on screen.

## Getting the Finnish right

- Lessons are fixed text in `content/`. AI must never invent Finnish during a lesson.
- Nothing has been checked by a Finnish speaker yet. Keep that notice in the app until it has.
- Check new Finnish with a spell checker such as Voikko, and say what is still unsure. A spell checker misses unnatural phrasing and wrong translations.
- Everyday spoken forms are the least certain part.

## The code

- `content/`: lesson text and its types. `chapters.ts` lists all 12 chapters, `steps.ts` the six steps. The app and the server both read these.
- `src/routes/`: one small file per page, for TanStack Router. Files under `_menu/` show the menu. `src/routeTree.gen.ts` is generated by the dev server and the build; commit it, don't edit it.
- `src/screens/`: what the pages and lesson steps show. Each step is given its chapter.
- `src/chapters/<id>/`: what only one chapter has: its drawing, its pattern practice and its role-play.
- `src/components/`: shared parts, such as the menu, the lesson frame and speech bubbles
- `src/lib/`: logic without screens. `answer.ts` marks answers, `review.ts` times reviews, `lesson.ts` builds the phrase lessons, `progress.ts` works out what's next.
- `src/lib/store/`: saves progress, in the browser for guests and on the server for the account. `App.tsx` picks one, and `src/lib/combine.ts` moves a guest's progress into the account.
- `src/styles/`: colours and sizes in `tokens.css`, shared basics in `base.css`. Everything else is a CSS Module beside its component.
- `server/`: a Hono server with SQLite. `settings.ts` reads the environment, `auth.ts` sets up Better Auth, `limits.ts` counts requests, `merge.ts` combines two sets of progress. Whose progress it is always comes from the session, never from the request. `schemas.ts` checks everything it's sent, and the app uses its types, so a mismatch fails `pnpm check`.
- `server/migrations/`: numbered database changes, each run once at start. Never edit one that has been used; add the next number. After upgrading Better Auth, a failing migration test means its tables changed and need a new migration.
- Word ids, rule ids (`drills`), chapter ids and step ids are saved in people's progress, so don't rename or remove them.

**To add a chapter:** write `content/<id>.ts` like `content/cafe.ts`, add it to its entry in `content/chapters.ts`, make its parts in `src/chapters/<id>/`, and list those in `src/chapters/index.ts`. Word and rule ids must be unique across all chapters. `src/components/Conversation.tsx` is the screen for a typed role-play; the chapter brings what is said back.

## Commands

Needs Node 24.11 or newer (not 25), and pnpm. Don't use npm here.

Packages must be at least 3 days old to install, set in `pnpm-workspace.yaml`. If a version is refused, use an older one or wait; don't add an exception without asking. The same goes for the pnpm version pinned in `package.json`.

Vite+ runs the dev server, build, tests, linting and formatting. Upgrade it with `pnpm exec vp migrate`. After every upgrade, check that it hasn't added `minimumReleaseAgeExclude` to `pnpm-workspace.yaml` again: it did the first time, and that switches off the 3-day rule for its own tools.

- `pnpm check`: formatting, linting and types. `pnpm exec vp check --fix` repairs what it can
- `pnpm test`: quick logic tests
- `pnpm run build && pnpm run build:preview && pnpm test:browser`: tests the whole app in a browser. Failures leave a screenshot in `shots/`
- `pnpm run build && OWNER_EMAIL=you@example.com pnpm start`: run it at http://localhost:8787. The sign-in code appears in the terminal

The browser tests need Playwright's browser. Download it once with `pnpm exec playwright install chromium`, or set `CHROMIUM_PATH` to a Chromium you already have.

GitHub runs all of this on every push.

Write tests first for logic. For screens, look at them at phone size and on a wide screen, in light and dark, before calling them done.

## Good to know

- `docs/superpowers/` holds designs and build plans. Where they disagree with this file or the code, they are out of date.
- This repository uses SHA-256, which some Git tools and hosts don't support. Check before choosing a host.
