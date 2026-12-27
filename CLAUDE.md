# Suomi arjessa

A web app for one adult beginner learning everyday Finnish, from zero to about A1. The person using it is also the person building it, for fun. Explain things in plain language and teach a little Finnish along the way.

This repository is public. Never commit personal details, chat links, passcodes, API keys or anything in `data/`.

## Where things stand

Chapter 2 of 12, "At the café", is built. The other chapters exist only as a plan in `docs/a1-curriculum.md`.

Ideas for next, in no fixed order. Ask which one before starting:

- **Chapter 1, "Hello!"** Needs no accounts. It is the first test of adding a second chapter: the screens import `cafe` directly, `src/lib/barista.ts` only knows café orders, and saved steps are not stored per chapter. Sort those out first, and keep progress people already have.
- **Recorded audio** to replace the browser's voice. The plan is Azure Speech, made once and stored. Fade the end of each clip and add a little silence. Try one clip before making the rest.
- **Claude as the barista**, behind the same screen as the prepared lines. Needs an API key, kept on the server.
- **Hosting**, so it works on a phone with shared progress.
- **Feedback on the café chapter** from actually using it. Every later chapter copies its flow, so change it early.

## How a chapter teaches

1. **Listen in:** a conversation before any teaching
2. **Phrases:** groups of about four or five, whole phrases mixed with words, recalled straight after each group
3. **Pattern:** notice it, then a short rule, then a few tries
4. **Ear:** long and short sounds, such as _tuli / tuuli / tulli_
5. **Role-play:** the centre of the chapter
6. **Quick round:** only phrases already taught, against your own time
7. **Mission:** do it in real life

Decisions behind it:

- Words belong to a real situation. Random word lists are what this app exists to avoid.
- Don't teach sets of similar words together, such as all the numbers, months or colours. Spread them out.
- The partitive comes in small doses: phrases first, rules second.
- Standard Finnish is what the learner produces. Everyday speech is shown beside it, to recognise.
- In role-play, understand mistakes and repeat them back correctly. Save tips for the end, three at most.
- No streaks, guilt or pronunciation scores.
- Practice can add a word to review, but only review can clear it. Practice often shows the word on screen.

## Getting the Finnish right

- Lessons are fixed text in `content/`. AI must never invent Finnish during a lesson.
- Nothing has been checked by a Finnish speaker yet. Keep that notice in the app until it has.
- Check new Finnish with a spell checker such as Voikko, and say what is still unsure. A spell checker misses unnatural phrasing and wrong translations.
- Everyday spoken forms are the least certain part.

## The code

- `content/`: lesson text and its types
- `src/lib/`: logic without screens. `answer.ts` marks answers, `review.ts` times reviews, `lesson.ts` builds the phrase lessons, `barista.ts` runs the role-play, `speech.ts` handles voices, `store.ts` saves progress.
- `src/screens/`: one file per step, plus shared parts in `bits.tsx` and `Exercise.tsx`
- `src/steps.ts`: the order of the steps. The server keeps its own list in `server/app.ts`; change both together.
- `server/`: a small Hono server with SQLite and one passcode
- Word ids are saved in people's progress, so don't rename or remove them.

## Commands

Needs Node 24.11 or newer (not 25), and pnpm. Don't use npm here.

Packages must be at least 3 days old to install, set in `pnpm-workspace.yaml`. If a version is refused, use an older one or wait; don't add an exception without asking. The same goes for the pnpm version pinned in `package.json`.

Vite+ runs the dev server, build, tests, linting and formatting. Upgrade it with `pnpm exec vp migrate`. After every upgrade, check that it hasn't added `minimumReleaseAgeExclude` to `pnpm-workspace.yaml` again: it did the first time, and that switches off the 3-day rule for its own tools.

- `pnpm check`: formatting, linting and types. `pnpm exec vp check --fix` repairs what it can
- `pnpm test`: quick logic tests
- `pnpm run build && pnpm run build:preview && pnpm test:browser`: walks through the whole app in a browser, with and without sound
- `pnpm run build && APP_PASSCODE=<at least 8 characters> pnpm start`: run it at http://localhost:8787

The browser tests need Playwright's browser. Download it once with `pnpm exec playwright install chromium`, or set `CHROMIUM_PATH` to a Chromium you already have.

Write tests first for logic. For screens, look at them at phone size before calling them done.

## Good to know

- Available Finnish voices depend on the browser. On a Mac, Chrome offered nine and a Firefox-based browser only one, Satu, with a click after each clip. Without any Finnish voice, the app shows the text instead.
- Microphone recording is built but has not been tried with a real microphone.
- `docs/superpowers/` holds the original design and first build plan. Where they disagree with this file or the code, they are out of date.
- This repository uses SHA-256, which some Git tools and hosts don't support. Check before choosing a host.
