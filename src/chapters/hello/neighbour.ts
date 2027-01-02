// The neighbours' prepared lines. Pure logic, like the barista's.
import type { Line } from '../../../content/types.ts'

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

// Missing dots never stop anyone from understanding.
const plain = (s: string) => s.normalize('NFC').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o')
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Words that are not names or countries here. */
const COMMON = new Set(
  `hei moi moikka huomenta paivaa iltaa hyvaa hyvin joo juu kylla kiitos kiitti ei en et se ja mina ma sina sa han olen oon
  ole oo olet oot on nimeni nimi minun mun nimesi uusi naapuri hauska tavata kotoisin kotosin anteeksi ymmarra tieda mita
  mika mista kuuluu enta sinulle sulle nahdaan puhun puhu suomea suomee vahan suomalainen ihan myos
  i am i'm my name is the from a an yes no not hello hi you are and do`
    .split(/\s+/)
    .filter(Boolean),
)

interface Heard {
  /** Words by sentence, as written. */
  parts: string[][]
  has: (...any: string[]) => boolean
}
const hearIn = (said: string): Heard => {
  const parts = said
    .normalize('NFC')
    .split(/[.,!?;]+/)
    .map((p) => p.match(/[\p{L}\p{M}’'-]+/gu) ?? [])
    .filter((p) => p.length > 0)
  const words = new Set(parts.flat().map(plain))
  return { parts, has: (...any) => any.some((w) => words.has(w)) }
}
const isCommon = (w: string) => COMMON.has(plain(w))
const isFrom = (w: string) => /.{2}st[aä]$/i.test(w)
const english = (h: Heard) => h.has('i', "i'm", 'my', 'name', 'is', 'from', 'yes', 'no')

/** The unknown words right after one of `starts`, three at most. */
function after(h: Heard, starts: string[]): string[] {
  for (const part of h.parts) {
    const at = part.findLastIndex((w, i) => starts.includes(plain(w)) && part[i + 1] && !isCommon(part[i + 1]!))
    if (at < 0) continue
    const rest = part.slice(at + 1)
    const end = rest.findIndex(isCommon)
    return rest.slice(0, end < 0 ? 3 : Math.min(end, 3))
  }
  return []
}
/** A sentence that is nothing but unknown words: "Alex", "Kanada". */
const bare = (h: Heard) =>
  h.parts
    .map((p) => (['mina', 'ma'].includes(plain(p[0]!)) ? p.slice(1) : p))
    .find((p) => p.length > 0 && p.length <= 3 && !p.some(isCommon)) ?? []
const nameFrom = (words: string[]) => words.map(capital).join(' ').slice(0, 40) || undefined

/** A name that is clearly introduced, so it also counts before it was asked for. */
const introduced = (h: Heard) => {
  if (english(h)) return undefined
  const found = after(h, ['olen', 'oon', 'olet', 'nimeni', 'nimi', 'on'])
  // "En olen Anna" is a slip for "I'm not Anna", and "Olen Kanadasta" is about a country.
  const denied = h.parts.some((p) => p.some((w) => plain(w) === 'en') && p.some((w) => w === found[0]))
  return denied || found.some(isFrom) ? undefined : nameFrom(found)
}
const placed = (h: Heard) => (english(h) ? undefined : h.parts.flat().find((w) => isFrom(w) && !isCommon(w)))
const no = (h: Heard) => h.has('en', 'ei')
const yes = (h: Heard) => h.has('olen', 'oon', 'joo', 'juu', 'kylla')

const name: Turn = {
  key: 'name',
  ask: { fi: 'Mikä sinun nimesi on?', en: "What's your name?" },
  hint: 'Minä olen Alex.',
  hear: (h) => (english(h) ? undefined : (introduced(h) ?? nameFrom(after(h, ['olen', 'oon'])) ?? nameFrom(bare(h)))),
  react: (f) => ({ fi: `Hei, ${f.name}!`, en: `Hi, ${f.name}!` }),
}
const bye: Turn = {
  key: 'bye',
  ask: { fi: 'Nähdään!', en: 'See you!' },
  hint: 'Nähdään! Hei hei!',
  hear: (h) => (h.has('nahdaan', 'hei', 'moi', 'moikka', 'heippa', 'nakemiin', 'kiitos') ? 'bye' : undefined),
  react: () => ({ fi: 'Hei hei!', en: 'Bye!' }),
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
        hear: (h) => (no(h) ? 'no' : yes(h) || introduced(h) ? 'yes' : undefined),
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
        hear: (h) => {
          if (english(h)) return undefined
          return placed(h) ?? nameFrom(after(h, ['olen', 'oon', 'kotoisin', 'kotosin'])) ?? nameFrom(bare(h))
        },
        react: () => ({ fi: 'Ahaa!', en: 'I see!' }),
      },
      {
        key: 'speaks',
        ask: { fi: 'Puhutko suomea?', en: 'Do you speak Finnish?' },
        hint: 'Puhun vähän suomea.',
        hear: (h) => (no(h) ? 'no' : h.has('puhun', 'vahan', 'joo', 'juu', 'kylla') ? 'yes' : undefined),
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
        hear: (h) => (no(h) || introduced(h) ? 'no' : yes(h) ? 'yes' : undefined),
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
        hear: (h) =>
          h.has('enta', 'sinulle', 'sulle')
            ? 'asked'
            : h.has('hyvaa', 'hyvin', 'kiitos', 'kiitti')
              ? 'fine'
              : undefined,
        react: (f) =>
          f.feels === 'asked' ? { fi: 'Kiitos, hyvää.', en: 'Fine, thanks.' } : { fi: 'Hyvä!', en: 'Good!' },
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

function slipsIn(h: Heard): string[] {
  const slips: string[] = []
  const pairs = h.parts.flatMap((p) => p.slice(1).map((w, i) => `${plain(p[i]!)} ${plain(w)}`))
  const said = (...any: string[]) => any.some((x) => pairs.includes(x))
  if (said('mina olet', 'mina on', 'ma olet', 'ma on')) slips.push('After minä, it is olen: minä olen.')
  if (said('mina ei', 'mina et', 'ma ei', 'ma et')) slips.push('With minä, "not" is en: minä en ole.')
  if (said('en olen', 'ei olen', 'en oon')) slips.push('After "not", olen becomes ole: en ole.')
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

  if (h.has('ymmarra', 'hitaasti', 'hitaammin', 'uudestaan')) return say(line(turn.ask))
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
    const known = turn.key === 'greet' && m.k === 1 && value === 'yes' ? 'Anna' : introduced(h)
    if (known) facts.name = known
  }
  if (waiting('from')) {
    const from = placed(h)
    if (from) facts.from = from
  }

  const slips = slipsIn(h)
  if (
    turn.key === 'name' &&
    ['mina', 'ma'].includes(plain(h.parts.find((p) => p.length > 1)?.[0] ?? '')) &&
    !h.has('olen', 'oon', 'olet', 'on')
  )
    slips.push('To say who you are, use olen: minä olen.')
  if (turn.key === 'from' && !isFrom(value))
    slips.push('"From" is an ending in Finnish, often -sta or -stä: Kanada, Kanadasta.')
  if (value === 'fine') slips.push('It is friendly to ask back: Entä sinulle?')

  const next: Meeting = { ...heard, facts, slips: [...m.slips, ...slips] }
  const following = turnOf(next)
  return following
    ? say(line(turn.react(facts), following.ask), next)
    : say(line(turn.react(facts)), { ...next, done: true })
}

/** What the learner could say next. */
export const hint = (m: Meeting): string => turnOf(m)?.hint ?? ''

export const wrapUp = (m: Meeting): string[] => [...new Set(m.slips)].slice(0, 3)
