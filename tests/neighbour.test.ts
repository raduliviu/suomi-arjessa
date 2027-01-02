import { expect, test } from 'vite-plus/test'
import { hint, MEETINGS, reply, start, wrapUp, type Meeting } from '../src/chapters/hello/neighbour.ts'

const talk = (k: number, ...said: string[]): Meeting => said.reduce(reply, start(k))
const last = (m: Meeting) => m.log.at(-1)!.fi

test('meeting the new neighbour', () => {
  let m = start(0)
  expect(last(m)).toBe('Hei! Oletko sinä uusi naapuri?')
  m = reply(m, 'Joo, olen.')
  expect(last(m)).toBe('Hauska tavata! Minä olen Anna. Mikä sinun nimesi on?')
  m = reply(m, 'Minä olen Alex.')
  expect(last(m)).toBe('Hei, Alex! Mistä sinä olet kotoisin?')
  m = reply(m, 'Olen kotoisin Kanadasta.')
  expect(last(m)).toBe('Ahaa! Puhutko suomea?')
  m = reply(m, 'Puhun vähän suomea.')
  expect(last(m)).toBe('Hienoa! Nähdään!')
  m = reply(m, 'Nähdään!')
  expect(m.done).toBe(true)
  expect(wrapUp(m)).toEqual([])
})
test('being taken for someone else', () => {
  let m = start(1)
  expect(last(m)).toBe('Huomenta! Oletko sinä Anna?')
  m = reply(m, 'En ole. Minä olen Alex.')
  expect(last(m)).toBe('Anteeksi, Alex! Minä olen Mikko. Mitä kuuluu?')
  m = reply(m, 'Kiitos, hyvää. Entä sinulle?')
  expect(last(m)).toBe('Kiitos, hyvää. Nähdään!')
  m = reply(m, 'hei hei')
  expect(m.done).toBe(true)
  expect(wrapUp(m)).toEqual([])
})
test.each([
  ['Alex', 'Alex'],
  ['alex', 'Alex'],
  ['Hei! Mä oon Alex', 'Alex'],
  ['Minun nimeni on Anna-Maria Virtanen.', 'Anna-Maria Virtanen'],
  ['mun nimi on José', 'José'],
  ['Olen Kosta', 'Kosta'],
  ['Nimeni on O’Brien', 'O’Brien'],
  ['Hauska tavata, Anna! Minä olen 李', '李'],
])('hears the name in "%s"', (said, name) => expect(talk(0, 'joo', said).facts.name).toBe(name))
test.each(['my name is Alex', 'I am Alex', 'hauska tavata', '???', 'en tiedä', 'Minä olen'])(
  'does not take a name from "%s"',
  (said) => {
    const m = talk(0, 'joo', said)
    expect(m.facts.name).toBeUndefined()
    expect(last(m)).toContain('Mikä sinun nimesi on?')
  },
)
test('a name or country given early is not asked for again', () => {
  const m = talk(0, 'Joo, olen. Minä olen Alex.')
  expect(last(m)).toBe('Hauska tavata, Alex! Minä olen Anna. Mistä sinä olet kotoisin?')
  expect(last(talk(0, 'joo', 'Minä olen Alex ja olen kotoisin Kanadasta'))).toBe('Hei, Alex! Puhutko suomea?')
})
test('saying that you are Anna after all', () => {
  expect(last(talk(1, 'Joo, olen.'))).toBe('Hauska tavata, Anna! Minä olen Mikko. Mitä kuuluu?')
})
test('a country without its ending is understood, and explained at the end', () => {
  const m = talk(0, 'joo', 'Alex', 'Kanada')
  expect(last(m)).toContain('Puhutko suomea?')
  expect(wrapUp(m).join()).toContain('Kanadasta')
  expect(talk(0, 'joo', 'Alex', 'I am from Canada').facts.from).toBeUndefined()
})
test('wrong forms are understood, and explained at the end', () => {
  expect(wrapUp(talk(0, 'joo', 'minä olet Alex')).join()).toContain('minä olen')
  expect(wrapUp(talk(0, 'joo', 'minä Alex')).join()).toContain('minä olen')
  expect(wrapUp(talk(1, 'minä ei ole')).join()).toContain('minä en ole')
  expect(wrapUp(talk(1, 'en olen')).join()).toContain('en ole')
  expect(talk(1, 'en olen Anna').facts.name).toBeUndefined()
})
test('"no" to "do you speak Finnish?" is fine too', () =>
  expect(last(talk(0, 'joo', 'Alex', 'Kanadasta', 'en puhu'))).toBe('Ei se mitään! Nähdään!'))
test('asking for it again repeats the question', () => {
  for (const said of ['Anteeksi, en ymmärrä.', 'Voitko puhua hitaammin?', 'uudestaan', 'Hei!'])
    expect(last(talk(0, said)), said).toBe('Oletko sinä uusi naapuri?')
  expect(last(talk(0, 'yes I am'))).toBe('Anteeksi? Oletko sinä uusi naapuri?')
})
test('not asking back gives a tip, and there are at most three', () => {
  expect(wrapUp(talk(1, 'en ole', 'Alex', 'hyvää')).join()).toContain('Entä sinulle?')
  expect(wrapUp(talk(1, 'minä ei olen', 'minä olet Alex', 'hyvää')).length).toBeLessThanOrEqual(3)
})
test('following the hints finishes every meeting without a tip', () => {
  for (const k of MEETINGS.keys()) {
    let m = start(k)
    for (let n = 0; n < 8 && !m.done; n++) m = reply(m, hint(m))
    expect(m.done, MEETINGS[k]!.task).toBe(true)
    expect(wrapUp(m)).toEqual([])
  }
})
test('nothing more is said when it is over', () => {
  const m = talk(0, 'joo', 'Alex', 'Kanadasta', 'vähän', 'moikka')
  expect(reply(m, 'hei')).toBe(m)
})
