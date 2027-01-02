// The neighbours' prepared lines. Pure logic, like the barista's.
import type { Line } from '../../../content/types.ts'
import { affirms, countryIn, hearIn, isFrom, lacksVerb, nameIn, no, plain, type Heard } from './hearing.ts'

type Said = Pick<Line, 'who' | 'fi' | 'en'>
type Text = Pick<Line, 'fi' | 'en'>
type Key = 'greet' | 'name' | 'from' | 'speaks' | 'feels' | 'bye'
type Facts = Partial<Record<Key, string>>

interface Turn {
  key: Key
  ask: Text
  hint: string
  /** What was answered, or nothing if it wasn't understood. */
  hear: (h: Heard) => string | undefined
  /** What they say to the answer, before the next question. */
  react: (facts: Facts) => Text
}
export interface Meeting {
  /** Which one, in MEETINGS. */
  k: number
  facts: Facts
  log: (Omit<Said, 'en'> & { en?: string })[]
  slips: string[]
  done: boolean
}

const yes = (h: Heard) => affirms(h, 'olen', 'oon', 'joo', 'juu', 'kylla')
const isAnna = (name: string | undefined) => name !== undefined && plain(name).split(' ')[0] === 'anna'

const name: Turn = {
  key: 'name',
  ask: { fi: 'Mikä sinun nimesi on?', en: "What's your name?" },
  hint: 'Minä olen Alex.',
  hear: (h) => nameIn(h, true),
  react: (f) => ({ fi: `Hei, ${f.name}!`, en: `Hi, ${f.name}!` }),
}
const bye: Turn = {
  key: 'bye',
  ask: { fi: 'Nähdään!', en: 'See you!' },
  hint: 'Nähdään! Hei hei!',
  hear: (h) =>
    h.has('nahdaan', 'hei', 'heihei', 'moi', 'moimoi', 'moikka', 'heippa', 'nakemiin', 'kiitos') ? 'bye' : undefined,
  react: () => ({ fi: 'Hei hei!', en: 'Bye!' }),
}

const FEELS: Record<string, Text> = {
  asked: { fi: 'Kiitos, hyvää.', en: 'Fine, thanks.' },
  fine: { fi: 'Hyvä!', en: 'Good!' },
  so: { fi: 'Ahaa!', en: 'I see!' },
  bad: { fi: 'Voi ei!', en: 'Oh no!' },
}

export const MEETINGS: { task: string; hello: Text; turns: Turn[] }[] = [
  {
    task: 'You have just moved in. Someone stops to talk to you on the stairs. Say who you are and where you come from.',
    hello: { fi: 'Hei!', en: 'Hi!' },
    turns: [
      {
        key: 'greet',
        ask: { fi: 'Oletko sinä uusi naapuri?', en: 'Are you the new neighbour?' },
        hint: 'Joo, olen.',
        hear: (h) => (no(h) ? 'no' : yes(h) || nameIn(h, false) ? 'yes' : undefined),
        react: (f) => ({
          fi: `Hauska tavata${f.name ? `, ${f.name}` : ''}! Minä olen Anna.`,
          en: `Nice to meet you${f.name ? `, ${f.name}` : ''}! I'm Anna.`,
        }),
      },
      name,
      {
        key: 'from',
        ask: { fi: 'Mistä sinä olet kotoisin?', en: 'Where are you from?' },
        hint: 'Olen kotoisin Kanadasta.',
        hear: (h) => countryIn(h, true),
        react: () => ({ fi: 'Ahaa!', en: 'I see!' }),
      },
      {
        key: 'speaks',
        ask: { fi: 'Puhutko suomea?', en: 'Do you speak Finnish?' },
        hint: 'Puhun vähän suomea.',
        hear: (h) =>
          affirms(h, 'puhun', 'puhu', 'puhut', 'vahan', 'joo', 'juu', 'kylla') ? 'yes' : no(h) ? 'no' : undefined,
        react: (f) =>
          f.speaks === 'no' ? { fi: 'Ei se mitään!', en: "That's all right!" } : { fi: 'Hienoa!', en: 'Great!' },
      },
      bye,
    ],
  },
  {
    task: 'It is the next morning. A neighbour takes you for someone else. Put it right, and ask how they are.',
    hello: { fi: 'Huomenta!', en: 'Good morning!' },
    turns: [
      {
        key: 'greet',
        ask: { fi: 'Oletko sinä Anna?', en: 'Are you Anna?' },
        hint: 'En ole. Minä olen Alex.',
        hear: (h) => {
          const said = nameIn(h, false)
          if (no(h) || (said && !isAnna(said))) return 'no'
          return yes(h) || said ? 'yes' : undefined
        },
        react: (f) =>
          f.greet === 'yes'
            ? { fi: 'Hauska tavata, Anna! Minä olen Mikko.', en: "Nice to meet you, Anna! I'm Mikko." }
            : {
                fi: `Anteeksi${f.name ? `, ${f.name}` : ''}! Minä olen Mikko.`,
                en: `Sorry${f.name ? `, ${f.name}` : ''}! I'm Mikko.`,
              },
      },
      name,
      {
        key: 'feels',
        ask: { fi: 'Mitä kuuluu?', en: 'How are you?' },
        hint: 'Kiitos, hyvää. Entä sinulle?',
        hear: (h) => {
          const well = h.has('hyvaa', 'hyva', 'hyvin')
          if (no(h)) return well ? 'bad' : 'so'
          const back = h.has('enta', 'sinulle', 'sulle') || h.said('mita kuuluu', 'ja sina', 'ja sa')
          return back ? 'asked' : well || h.has('kiitos', 'kiitti', 'ihan', 'ok', 'okei') ? 'fine' : undefined
        },
        react: (f) => FEELS[f.feels!]!,
      },
      bye,
    ],
  },
]

const line = (...texts: Text[]): Said => ({
  who: 'them',
  fi: texts.map((t) => t.fi).join(' '),
  en: texts.map((t) => t.en).join(' '),
})
const turnOf = (m: Meeting) => MEETINGS[m.k]!.turns.find((t) => m.facts[t.key] === undefined)

export const start = (k: number): Meeting => {
  const { hello, turns } = MEETINGS[k]!
  return { k, facts: {}, slips: [], done: false, log: [line(hello, turns[0]!.ask)] }
}

/** `key` is the question that was answered. */
function slipsIn(h: Heard, key: Key, value: string): string[] {
  const slips: string[] = []
  const add = (found: boolean, tip: string) => found && slips.push(tip)
  add(h.said('mina olet', 'mina on', 'mina ole', 'ma olet', 'ma on', 'ma ole'), 'After minä, it is olen: minä olen.')
  add(h.said('mina ei', 'mina et', 'ma ei', 'ma et'), 'With minä, "not" is en: minä en ole.')
  add(h.said('en olen', 'ei olen', 'en oon'), 'After "not", olen becomes ole: en ole.')
  add(h.said('en puhun', 'ei puhun'), 'After "not", puhun loses its -n: en puhu.')
  add(key === 'speaks' && affirms(h, 'puhu', 'puhut'), 'After minä, it is puhun: minä puhun.')
  add(key === 'name' && lacksVerb(h, value), 'To say who you are, use olen: minä olen.')
  add(
    key === 'from' && !isFrom(value) && !/l[aä]inen$/i.test(value),
    '"From" is an ending in Finnish, often -sta or -stä: Kanada, Kanadasta.',
  )
  add(value === 'fine', 'It is friendly to ask back: Entä sinulle?')
  return slips
}

export function reply(m: Meeting, said: string): Meeting {
  const turn = turnOf(m)
  if (m.done || !turn) return m
  const h = hearIn(said)
  const heard: Meeting = { ...m, log: [...m.log, { who: 'you', fi: said.trim() }] }
  const say = (next: Said, change: Partial<Meeting> = {}): Meeting => ({
    ...heard,
    ...change,
    log: [...heard.log, next],
  })

  if (h.has('ymmarra', 'hitaasti', 'hitaammin', 'uudestaan', 'toistaa')) return say(line(turn.ask))
  const value = turn.hear(h)
  if (value === undefined)
    return say(
      h.has('hei', 'moi', 'huomenta', 'paivaa', 'anteeksi')
        ? line(turn.ask)
        : line({ fi: 'Anteeksi?', en: 'Sorry?' }, turn.ask),
    )

  const facts: Facts = { ...m.facts, [turn.key]: value }
  const waiting = (key: Key) => facts[key] === undefined && MEETINGS[m.k]!.turns.some((t) => t.key === key)
  if (waiting('name')) {
    const known = m.k === 1 && value === 'yes' ? 'Anna' : nameIn(h, false)
    if (known) facts.name = known
  }
  if (waiting('from')) {
    const from = countryIn(h, false)
    if (from) facts.from = from
  }

  const next: Meeting = { ...heard, facts, slips: [...m.slips, ...slipsIn(h, turn.key, value)] }
  const following = turnOf(next)
  return following
    ? say(line(turn.react(facts), following.ask), next)
    : say(line(turn.react(facts)), { ...next, done: true })
}

/** What the learner could say next. */
export const hint = (m: Meeting): string => turnOf(m)?.hint ?? ''

export const wrapUp = (m: Meeting): string[] => [...new Set(m.slips)].slice(0, 3)
