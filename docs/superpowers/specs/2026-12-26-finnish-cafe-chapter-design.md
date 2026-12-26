# Finnish learning app: first chapter, "At the café"

Status: approved. The chapter flow was reworked after the methodology review; see "Revised chapter flow", which replaces steps 1-5 below.

Lines marked **(my call)** are Claude's proposals, not things you asked for. Change any of them.

## Why

For an adult beginner who wants everyday basics. A1 is a milestone, not a deadline. Each chapter is built around a real situation that ties the words and the grammar together, so words never arrive at random. It should also be fun to build.

## What the first version does

A web app for one person that opens on phone and laptop, can be added to the home screen, and keeps the same progress in both places. It has one chapter with five steps:

1. **Words.** About 15 words and phrases, each with audio and an English meaning: *kahvi, tee, maito, pulla*, numbers 1-10, *kiitos*, *Saisinko kahvin?* ("Could I have a coffee?"), *Paljonko se maksaa?* ("How much is it?").
2. **Grammar.** One idea only: after numbers above one, the word changes. *Yksi kahvi*, but *kaksi kahvia*. Also *kaksi teetä*, *kaksi pullaa*.
3. **Practice.** Listen and choose, fill the gap, type the phrase, then say it aloud and compare your recording with the model voice.
4. **Role-play.** Claude is the barista. You reply by speaking or typing. If you speak, you see what was understood and can fix it before sending. It ends when you've ordered and paid, followed by up to three short tips.
5. **Mission.** Order something in Finnish at a real café, then tick it off.

Across the chapter:

- **Review:** words you miss come back later, at growing intervals.
- **Spoken Finnish:** shown beside the standard form, for recognition: *yksi / yks*, *kaksi / kaks*, *minä otan / mä otan*.
- **"This looks wrong" button:** saves the sentence to a list you can show a Finnish speaker.
- **No streaks or guilt:** you continue where you stopped. **(my call)**

## Revised chapter flow

Use Finnish more, study it a little less. Each chapter runs:

1. **Listen in.** A short café conversation, heard before any teaching. First the gist, then the text, then how it sounds in everyday speech.
2. **Phrases.** Small groups of about five, whole phrases mixed with words, recalled straight after each group.
3. **Notice the pattern.** Spot what changes, then a short rule, then four quick tries.
4. **Train your ear.** Long and short sounds: *tuli, tuuli, tulli*.
5. **Order from the barista.** The centre of the chapter. A small task each time. The barista repeats your order in the right form, and up to three tips come at the end.
6. **Quick round.** Only familiar phrases, done again a little faster. It shows your own times, nothing else.
7. **Mission.** The real café, with a line for when people switch to English.

The barista starts with prepared lines. Claude joins later, behind the same screen.

## Rules for the AI

- Lesson content is fixed and stored in the app. Claude never invents it during a lesson.
- Exercises are marked against stored answers, not by Claude.
- The barista gets the chapter's word list. The app checks each reply against it, retries once if the reply is too hard, then falls back to a prepared line.
- Tips are worded as advice, not verdicts. There are no pronunciation scores.
- If the AI or speech service is down, steps 1-3 and review still work, except new recordings being turned into text.
- I draft the chapter and check word forms against published sources. It is labelled "not yet checked by a Finnish speaker" until someone has.

## Not in the first version

More chapters, other users, live voice calls, exam practice, reminders, app stores.

It would be a failure if it taught wrong Finnish confidently, or if words felt random again.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **Web app on the home screen (you picked this)** | Works on phone and laptop, quick to change; needs a small server |
| Phone app | Best microphone and reminders; slower to build and install |
| Laptop only | Quickest, nothing to host; not with you when out |

## How it gets made (my calls)

- **App:** TypeScript, with React for the screens and one small Node server.
- **Progress:** a SQLite database on the server. Access by a single passcode.
- **Chapter:** one data file, so new chapters need no new code.
- **Tutor:** the Claude API, with the model set in configuration so we can compare them.
- **Speech:** Azure for both the Finnish voice and speech-to-text, so there is only one speech account. Lesson audio is made once and stored. Your recordings are sent to Azure for transcription and are not kept by the app.
- **Review timing:** the open-source `ts-fsrs` library.
- **Keys:** kept on the server, never in the browser or the code.

## What you would need

- A private GitHub repository, so the work is saved.
- A Claude API key and an Azure Speech key. Not needed to start: the first build can run with stand-ins.
- A small hosting account, chosen when it's ready to go on your phone.

Estimated AI and speech use: about $5-16 a month at 15 minutes a day, hosting not included.

## Build order

1. Steps 1-3 and review, usable in a browser.
2. Audio and recording.
3. The barista role-play.
4. Hosting, then trying it on your real phone.

## Done when

- You can finish the whole chapter on your phone and see the same progress on your laptop.
- A missed word returns in review.
- The barista stays within the chapter's words across ten test conversations, or uses a prepared line.
- You've ordered a coffee in Finnish.
