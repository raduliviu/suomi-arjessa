# Café chapter, milestone 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Words, grammar, practice, review, mission and "this looks wrong" for "At the café", usable in a browser with saved progress.

**Architecture:** A React app holds the lesson logic. A small Hono server stores progress in SQLite behind one passcode. The app talks to a `Store` interface with two versions: the server, and in-memory for a preview build.

**Tech Stack:** TypeScript, React, Vite, Hono, `node:sqlite`, ts-fsrs, Vitest, Playwright for a browser check.

**Spec:** `docs/superpowers/specs/2026-12-26-finnish-cafe-chapter-design.md`

## Global Constraints

- Lesson content is fixed in one data file; exercises are marked against stored answers.
- Label shown in the app: "not yet checked by a Finnish speaker".
- No streaks, no pronunciation scores. Keys and passcode never reach the browser bundle.
- Later milestones: stored Azure audio and transcription, the barista, hosting and home-screen install.
- Until then, audio is the device's own Finnish voice. Without one, the text is shown instead.

## Review Focus

1. Typing `kaksi teeta` on a keyboard without ä: "almost", shown the right spelling, not plain wrong.
2. Capitals, extra spaces or missing punctuation: still correct.
3. No Finnish voice on the device: listening exercises stay answerable.
4. Leaving practice halfway: it resumes at the same exercise.
5. Saving fails because the connection drops: the learner is told, and it retries.

## Task 1: Content and answer checking

**Files:** `content/types.ts`, `content/cafe.ts`, `src/lib/answer.ts`; tests `tests/content.test.ts`, `tests/answer.test.ts`

**Produces:** `cafe: Chapter`; `checkAnswer(input: string, accepted: string[]): 'correct' | 'almost' | 'wrong'`

- [ ] Tests: `KAKSI  kahvia!` is correct; `kaksi teeta` is almost; `kaksi kahvi` is wrong; ids are unique; every exercise points to a real word; every listen answer is among its options.
- [ ] Implement, run `npm test`, commit.

## Task 2: Review timing

**Files:** `src/lib/review.ts`; test `tests/review.test.ts`

**Produces:** `grade(card: Card | undefined, result: Result, now: Date): Card`, `dueIds(cards, now): string[]`, `reviveCard(json): Card`

- [ ] Tests: a wrong word is due sooner than a right one; repeated right answers lengthen the gap; a card survives JSON.
- [ ] Implement with ts-fsrs, run tests, commit.

## Task 3: Server

**Files:** `server/db.ts`, `server/app.ts`, `server/main.ts`; test `tests/server.test.ts`

**Produces:** `openDb(path)`, `createApp({ db, passcode })`; routes `POST /api/login`, `GET /api/state`, `PUT /api/cards/:id`, `PUT /api/steps/:id`, `POST /api/flags`, `DELETE /api/flags/:id`

- [ ] Tests: state without login is 401; wrong passcode 401; the sixth attempt within a minute after five failures is 429; saved card, step and flag come back; unknown step id is 400.
- [ ] Implement, run tests, commit.

## Task 4: The app

**Files:** `src/lib/store.ts`, `src/lib/speech.ts`, `src/App.tsx`, `src/screens/*.tsx`, `src/styles.css`; browser check `tests/e2e.mjs`

- [ ] Build the screens: home, words, grammar, practice, review, mission, flagged list.
- [ ] Browser check at phone size: log in, finish practice with one deliberate mistake, reload halfway, confirm the missed word appears in review, flag a sentence.
- [ ] Commit.
