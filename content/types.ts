import type { StepId } from './steps.ts'

export interface Word {
  id: string
  fi: string
  en: string
  /** Everyday spoken form, for recognition. */
  spoken?: string
  /** Other right ways to say it, in reach of its tiles. */
  also?: string[]
  note?: string
  /** Something others say to you: only needs to be understood, not produced. */
  receptive?: boolean
}
export interface Choice {
  question: string
  options: string[]
  answer: string
}
export interface Line {
  who: 'them' | 'you'
  fi: string
  en: string
  spoken?: string
}

/** A word with a gap to fill. `base` is the form to start from, and `after` is what follows the gap. */
export interface Gap {
  kind: 'gap'
  before: string
  base: string
  after?: string
  answers: string[]
  en: string
  why: string
}
/** Put the tiles in order. */
export interface Build {
  kind: 'build'
  prompt: string
  tiles: string[]
  answers: string[]
  why?: string
}
/** `cardId` is the word or rule whose review the answer counts for. */
export type Exercise = { id: string; cardId: string } & (
  | { kind: 'choose'; say: string; options: string[]; answer: string }
  | { kind: 'type'; prompt: string; answers: string[] }
  | Gap
  | Build
)

/** One grammar rule to practise. It is reviewed like a word, with another sentence each time. */
export interface Drill {
  /** Saved in people's progress. Never the same as a word's id. */
  id: string
  topicId: string
  /** Done in the pattern step. */
  lesson: (Gap | Build)[]
  /** Only seen in review. */
  more: (Gap | Build)[]
}

/** Text with some Finnish in it. */
export type Mixed = (string | { fi: string })[]

/** One thing to look up. Kept short: a rule, then examples. */
export interface GrammarTopic {
  /** Part of its address. */
  id: string
  title: string
  /** What grammar books call it. */
  term?: string
  summary: string
  /** The shortest example that shows it. */
  glance: string
  /** `ending` is what gets added to `fi`, and `after` is the rest of the sentence. */
  rules: { text: string; examples: { fi: string; ending?: string; after?: string; en: string }[] }[]
  /** Where the rules stop. */
  note?: string
  /** The step of its chapter that practises it. */
  practise?: StepId
}

export interface Chapter {
  id: string
  title: string
  titleFi: string
  /** What you can do by the end, in one sentence. */
  outcome: string
  /** What each step is called here. */
  steps: Record<StepId, { name: string; about: string }>
  conversation: {
    intro: string
    lines: Line[]
    gist: Choice
    detail: Choice
    /** Shown with the everyday forms. */
    everydayTip: string
  }
  words: Word[]
  groups: { title: string; ids: string[] }[]
  /** Said when all phrases are done. */
  phrasesDone: string
  /** Words that can be the tile too many when a phrase is built. */
  spareTiles: string[]
  noticing: { intro: string; pairs: [string, string][]; ask: Choice }
  /** In the order they are taught. The first is about what `noticing` shows. */
  drills: Drill[]
  /** Said when the pattern step is done. */
  patternDone: Mixed
  /** For looking up. The pattern step shows the same rules. */
  grammar: GrammarTopic[]
  quick: string[]
  mission: { task: string; script: { fi: string; en: string }[]; rescue: { fi: string; en: string } }
}
