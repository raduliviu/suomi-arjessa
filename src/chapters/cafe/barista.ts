// The barista's prepared lines. Pure logic, so a Claude-backed barista can replace it behind the same screen.
export type Stage = 'order' | 'more' | 'pay' | 'done'
export interface Said {
  who: 'staff' | 'you'
  fi: string
  en?: string
}
export interface Visit {
  stage: Stage
  cart: Record<string, number>
  log: Said[]
  slips: string[]
  paid?: 'card' | 'cash'
  /** The question to repeat if the learner asks. */
  question: Said
}

interface Item {
  base: string
  one: string
  many: string
  en: string
  plural: string
  price: number
}
export const MENU: Item[] = [
  { base: 'kahvi', one: 'kahvin', many: 'kahvia', en: 'coffee', plural: 'coffees', price: 2 },
  { base: 'tee', one: 'teen', many: 'teetä', en: 'tea', plural: 'teas', price: 2 },
  { base: 'pulla', one: 'pullan', many: 'pullaa', en: 'bun', plural: 'buns', price: 3 },
  {
    base: 'korvapuusti',
    one: 'korvapuustin',
    many: 'korvapuustia',
    en: 'cinnamon bun',
    plural: 'cinnamon buns',
    price: 3,
  },
  { base: 'mehu', one: 'mehun', many: 'mehua', en: 'juice', plural: 'juices', price: 2 },
]
const NUMBERS = [
  'nolla',
  'yksi',
  'kaksi',
  'kolme',
  'neljä',
  'viisi',
  'kuusi',
  'seitsemän',
  'kahdeksan',
  'yhdeksän',
  'kymmenen',
]
const NUMBERS_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const SPOKEN: Record<string, number> = { yks: 1, kaks: 2, viis: 5, kuus: 6, seittemän: 7 }

export const TASKS: { text: string; cart: Record<string, number>; pay: 'card' | 'cash'; example: string }[] = [
  {
    text: 'Order a coffee and a bun. Pay by card.',
    cart: { kahvi: 1, pulla: 1 },
    pay: 'card',
    example: 'Saisinko kahvin ja pullan?',
  },
  { text: 'Order two coffees. Pay by card.', cart: { kahvi: 2 }, pay: 'card', example: 'Kaksi kahvia, kiitos.' },
  {
    text: 'Order two teas and a cinnamon bun. Pay in cash.',
    cart: { tee: 2, korvapuusti: 1 },
    pay: 'cash',
    example: 'Kaksi teetä ja yksi korvapuusti, kiitos.',
  },
]

// Missing dots never stop the barista from understanding.
const plain = (s: string) => s.normalize('NFC').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o')
const wordsIn = (s: string) =>
  plain(s)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
const numberOf = (w: string): number | undefined => {
  if (/^\d+$/.test(w)) {
    const n = Number(w)
    return n >= 1 && n <= 10 ? n : undefined
  }
  const i = NUMBERS.findIndex((x) => plain(x) === w)
  if (i > 0) return i
  return Object.entries(SPOKEN).find(([k]) => plain(k) === w)?.[1]
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const list = (parts: string[], and: string) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} ${and} ${parts.at(-1)}`
const amount = (n: number) => NUMBERS[n] ?? String(n)
const amountEn = (n: number) => NUMBERS_EN[n] ?? String(n)
const priceOf = (id: string) => MENU.find((m) => m.base === id)!.price

const ASK: Said = { who: 'staff', fi: 'Mitä saisi olla?', en: 'What would you like?' }
const MORE: Said = { who: 'staff', fi: 'Tuleeko muuta?', en: 'Anything else?' }

export const start = (): Visit => ({
  stage: 'order',
  cart: {},
  slips: [],
  question: ASK,
  log: [{ who: 'staff', fi: 'Hei! Mitä saisi olla?', en: 'Hi! What would you like?' }],
})

export function reply(v: Visit, said: string): Visit {
  if (v.stage === 'done') return v
  const words = wordsIn(said)
  const has = (...any: string[]) => any.some((w) => words.includes(w))
  const heard: Visit = { ...v, log: [...v.log, { who: 'you', fi: said.trim() }] }
  const say = (line: Omit<Said, 'who'>, change: Partial<Visit> = {}): Visit => ({
    ...heard,
    ...change,
    log: [...heard.log, { who: 'staff', ...line }],
  })
  const sorry = () =>
    say({
      fi: `Anteeksi, ${v.question.fi.charAt(0).toLowerCase()}${v.question.fi.slice(1)}`,
      en: `Sorry, ${v.question.en!.charAt(0).toLowerCase()}${v.question.en!.slice(1)}`,
    })

  const no = has('ei', 'en')
  const slips: string[] = []
  const ordered: { item: Item; n: number }[] = []
  let n: number | undefined
  for (const w of words) {
    const number = numberOf(w)
    if (number) {
      n = number
      continue
    }
    const item = MENU.find((m) => [m.base, m.one, m.many].some((f) => plain(f) === w))
    if (!item) continue
    if (n && n > 1 && w !== plain(item.many))
      slips.push(`After ${NUMBERS[n]}, ${item.base} becomes ${item.many}: ${NUMBERS[n]} ${item.many}.`)
    if (n === 1 && w !== item.base) slips.push(`After yksi, the word stays as it is: yksi ${item.base}.`)
    if (!n && has('saisinko') && w === item.base) slips.push(`With "Saisinko", add -n: Saisinko ${item.one}?`)
    ordered.push({ item, n: n ?? 1 })
    n = undefined
  }

  if (v.stage === 'pay') {
    if (has('kortilla', 'kortti', 'kortin'))
      return say(
        { fi: 'Kiitos! Ole hyvä. Hei hei!', en: 'Thank you! Here you are. Bye!' },
        { stage: 'done', paid: 'card' },
      )
    if (has('kateisella', 'kateinen', 'kateista'))
      return say(
        { fi: 'Kiitos! Ole hyvä. Hei hei!', en: 'Thank you! Here you are. Bye!' },
        { stage: 'done', paid: 'cash' },
      )
    if (has('paljonko', 'paljonks', 'anteeksi', 'uudestaan')) return say(v.question)
    return sorry()
  }
  if (ordered.length && !no) {
    const cart = { ...v.cart }
    for (const { item, n } of ordered) cart[item.base] = (cart[item.base] ?? 0) + n
    const fi = list(
      ordered.map(({ item, n }) => `${amount(n)} ${n === 1 ? item.base : item.many}`),
      'ja',
    )
    const en = list(
      ordered.map(({ item, n }) => `${amountEn(n)} ${n === 1 ? item.en : item.plural}`),
      'and',
    )
    return say(
      { fi: `${capital(fi)}. ${MORE.fi}`, en: `${capital(en)}. ${MORE.en}` },
      { stage: 'more', cart, slips: [...v.slips, ...slips], question: MORE },
    )
  }
  if (v.stage === 'more' && !ordered.length && (no || has('paljonko', 'paljonks'))) {
    const total = Object.entries(v.cart).reduce((sum, [id, n]) => sum + n * priceOf(id), 0)
    const question: Said = {
      who: 'staff',
      fi: `${capital(amount(total))} euroa. Kortilla vai käteisellä?`,
      en: `${capital(amountEn(total))} euros. By card or in cash?`,
    }
    return say(question, { stage: 'pay', question })
  }
  if (has('hei', 'moi', 'anteeksi', 'uudestaan', 'joo', 'kylla')) return say(v.question)
  return sorry()
}

/** What the learner could say next. */
export const hint = (v: Visit, example: string): string =>
  v.stage === 'order' ? example : v.stage === 'more' ? 'Ei muuta, kiitos.' : 'Kortilla, kiitos. / Käteisellä, kiitos.'

export function wrapUp(v: Visit): string[] {
  const tips = [...new Set(v.slips)]
  const thanked = v.log.some((l) => l.who === 'you' && /kiit/i.test(l.fi))
  if (!thanked) tips.push('Add kiitos to your order. It does the job of "please".')
  return tips.slice(0, 3)
}
