export type Result = 'correct' | 'almost' | 'wrong'

const tidy = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const withoutDots = (s: string) => s.replace(/ä/g, 'a').replace(/ö/g, 'o')

/** Case, spacing and punctuation don't matter. Missing ä/ö dots count as "almost". */
export function checkAnswer(input: string, accepted: string[]): Result {
  const given = tidy(input)
  const wanted = accepted.map(tidy)
  if (wanted.includes(given)) return 'correct'
  return wanted.some((w) => withoutDots(w) === withoutDots(given)) ? 'almost' : 'wrong'
}
