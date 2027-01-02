// Works out what a beginner meant: names, countries, yes and no. Kind to mistakes and missing dots.
export const plain = (s: string) => s.normalize('NFC').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o')

/** Everyday words that are neither names nor countries. */
const COMMON = new Set(
  `hei heihei moi moimoi moikka huomenta paivaa iltaa hyvaa hyva hyvin joo juu kylla kiitos kiitti ei en et se ja mutta mina
  ma sina sa han me te he olen oon ole oo olet oot on nimeni nimi minun mun sinun sun nimesi uusi naapuri naapurisi
  hauska tavata kotoisin kotosin anteeksi ymmarra ymmarran tieda mita mika mista kuka kuuluu enta sinulle sulle nahdaan
  puhun puhu puhut suomea suomee vahan suomalainen ihan myos taalla tassa nyt vain juuri tosi asun toistaa
  i am i'm im my name is the from a an yes no not hello hi you are and do`
    .split(/\s+/)
    .filter(Boolean),
)
/** Spelled like a common word without its dots, or like an English one. */
const SHORT_NAMES = new Set(['mina', 'han', 'my', 'do', 'an', 'ma', 'sa', 'se', 'te', 'is'])
const ENGLISH = ['i', "i'm", 'im', 'am', 'my', 'name', 'is', 'from', 'yes', 'not', 'the', 'are']
const QUESTION = /^((puhu|ole|oo|ymmarra)t|voit|on|voisit|saa|saat)ko$|^(mita|mika|mista|kuka|missa)$/
/** Countries that are never a name, whatever their ending. */
const PLACE =
  /^(kanada|ruotsi|saksa|intia|suome|romania|viro|espanja|italia|ranska|puola|ukraina|kiina|englanni|amerika|yhdysvall|norja|tanska|britannia|turki|brasilia|vietnami|japani)/

const isCommon = (w: string) => COMMON.has(plain(w))
const isCapital = (w: string) => /^\p{Lu}/u.test(w)
const hasDots = (w: string) => /[äö]/i.test(w)
/** "From" somewhere: Kanadasta, Venäjältä. */
export const isFrom = (w: string) => /.{2}[sl]t[aä]$/i.test(w)
const isNationality = (w: string) => /.{2}l[aä]inen$/i.test(w)
const isMe = (w: string) => ['mina', 'ma'].includes(plain(w))

export interface Heard {
  /** Words by sentence, as written. Questions are left out. */
  parts: string[][]
  /** Whether any of these words was said, questions included. */
  has: (...any: string[]) => boolean
  /** Two words in a row. */
  said: (...any: string[]) => boolean
}
export function hearIn(text: string): Heard {
  const all = (text.normalize('NFC').match(/[^.,!?;]+[.,!?;]*/g) ?? [])
    .flatMap((s) => s.split(/\smutta\s|\s(?=ja\s)/i))
    .map((s) => ({ asks: s.includes('?'), words: s.match(/[\p{L}\p{M}’'-]+/gu) ?? [] }))
    .filter((p) => p.words.length > 0)
  const words = new Set(all.flatMap((p) => p.words.map(plain)))
  const pairs = new Set(all.flatMap((p) => p.words.slice(1).map((w, i) => `${plain(p.words[i]!)} ${plain(w)}`)))
  return {
    parts: all.filter((p) => !p.asks && !QUESTION.test(plain(p.words[0]!))).map((p) => p.words),
    has: (...any) => any.some((w) => words.has(w)),
    said: (...any) => any.some((w) => pairs.has(w)),
  }
}

const denies = (part: string[]) => part.some((w) => ['en', 'ei', 'et'].includes(plain(w)))
export const no = (h: Heard) => h.parts.some(denies)
/** One of these words, in a sentence without "not". */
export const affirms = (h: Heard, ...any: string[]) =>
  h.parts.some((p) => !denies(p) && p.some((w) => any.includes(plain(w))))
const isEnglish = (h: Heard) => ENGLISH.filter((w) => h.has(w)).length > 1

/** What follows "minä olen" or "nimeni on". */
function introducedIn(part: string[]): string[] {
  const at = part.findLastIndex((w, i) => {
    const v = plain(w)
    const before = part.slice(0, i).map(plain)
    if (v === 'olen' || v === 'oon') return true
    if (['ole', 'olet', 'oot'].includes(v)) return before.some(isMe)
    return v === 'on' && before.some((x) => x === 'nimi' || x === 'nimeni' || isMe(x))
  })
  if (at < 0) return []
  const rest = part.slice(at + 1)
  // A capital in the middle of a sentence marks a name, even one that looks like another word.
  const end = rest.findIndex((w) => isCommon(w) && (!isCapital(w) || hasDots(w)))
  return rest.slice(0, end < 0 ? 5 : Math.min(end, 5))
}
/** A sentence that is only the answer: "Alex", "Hei Alex", "Kanada". */
function bareIn(part: string[]): string[] {
  let words = part
  while (words.length > 1 && ['hei', 'moi', 'joo', 'kiitos', 'huomenta'].includes(plain(words[0]!)))
    words = words.slice(1)
  const [first, second] = words
  if (!first || words.length > 5) return []
  if (!second)
    return !isCommon(first) || (part.length === 1 && SHORT_NAMES.has(plain(first)) && !hasDots(first)) ? words : []
  // "Mina Smith" and "An Nguyen" are names. "minä Smith" is "I Smith".
  const looksFull = isCapital(first) && !hasDots(first) && isCapital(second) && SHORT_NAMES.has(plain(first))
  if (isMe(first) && !looksFull) words = words.slice(1)
  return (looksFull ? words.slice(1) : words).some(isCommon) ? [] : words
}
// In "Hei Anna! Alex", Anna is who you are talking to.
const greets = (part: string[]) => Number(['hei', 'moi', 'huomenta'].includes(plain(part[0]!)))
const greetingsLast = (a: string[], b: string[]) => greets(a) - greets(b)
const written = (words: string[]) => {
  const s = words.join(' ').slice(0, 60)
  return s === s.toLowerCase() ? s.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()) : s
}

/** The name in an answer. Before it was asked for, only a clear "minä olen Alex" counts. */
export function nameIn(h: Heard, asked: boolean): string | undefined {
  if (isEnglish(h)) return undefined
  const parts = h.parts.filter((p) => !denies(p))
  const found = [...parts.map(introducedIn), ...(asked ? [...parts].sort(greetingsLast).map(bareIn) : [])].find(
    (ws) => {
      const [first, second] = ws
      if (!first || PLACE.test(plain(first)) || (!second && isNationality(first) && h.has('olen', 'oon'))) return false
      return asked || (isCapital(first) && (!!second || !isFrom(first)))
    },
  )
  if (!found) return undefined
  return written(found.length > 1 && isFrom(found.at(-1)!) ? found.slice(0, -1) : found)
}

/** The country in an answer. Before it was asked for, it must be clear that it isn't a name. */
export function countryIn(h: Heard, asked: boolean): string | undefined {
  if (isEnglish(h)) return undefined
  const parts = h.parts.filter((p) => !denies(p))
  for (const part of parts) {
    const introduced = introducedIn(part)
    const found = part.find((w) => {
      if (asked && isNationality(w)) return true
      if (!isFrom(w) || isCommon(w)) return false
      const afterName = introduced.length > 1 && introduced.at(-1) === w
      return asked || afterName || PLACE.test(plain(w)) || part.some((x) => ['kotoisin', 'kotosin'].includes(plain(x)))
    })
    if (found) return found
  }
  if (!asked) return undefined
  for (const part of parts) {
    const at = part.findIndex((w) => ['kotoisin', 'kotosin'].includes(plain(w)))
    const words =
      at >= 0 && part[at + 1] ? part.slice(at + 1) : [introducedIn(part), bareIn(part)].find((w) => w.length > 0)
    if (words?.length && !words.some(isCommon)) return written(words)
  }
  return undefined
}

/** "minä Alex", without a verb. */
export const lacksVerb = (h: Heard, name: string) =>
  h.parts.some((p) => p.length > 1 && isMe(p[0]!) && p[1] === name.split(' ')[0]) ||
  h.parts.some((p) => p.length > 1 && isMe(p[0]!) && written(p.slice(1)) === name)
