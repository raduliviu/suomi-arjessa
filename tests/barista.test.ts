import { expect, test } from 'vite-plus/test'
import { reply, start, TASKS, wrapUp, type Visit } from '../src/chapters/cafe/barista.ts'

const talk = (...said: string[]): Visit => said.reduce(reply, start())
const last = (v: Visit) => v.log.at(-1)!.fi

test('a whole visit', () => {
  let v = start()
  expect(last(v)).toBe('Hei! Mitä saisi olla?')
  v = reply(v, 'Hei! Kaksi kahvia ja yksi pulla, kiitos.')
  expect(last(v)).toBe('Kaksi kahvia ja yksi pulla. Tuleeko muuta?')
  v = reply(v, 'Ei muuta, kiitos.')
  expect(last(v)).toBe('Seitsemän euroa. Kortilla vai käteisellä?')
  v = reply(v, 'Kortilla, kiitos')
  expect(v.stage).toBe('done')
  expect(v.paid).toBe('card')
  expect(wrapUp(v)).toEqual([])
})
test.each([
  ['Saisinko kahvin ja pullan?', { kahvi: 1, pulla: 1 }],
  ['mä otan teen', { tee: 1 }],
  ['kaks korvapuustia', { korvapuusti: 2 }],
  ['2 teeta', { tee: 2 }],
  ['kahvi, tee ja mehu', { kahvi: 1, tee: 1, mehu: 1 }],
])('understands "%s"', (said, cart) => expect(talk(said).cart).toEqual(cart))
test('a wrong ending is understood, repeated correctly, and explained at the end', () => {
  const v = talk('kaksi kahvi kiitos')
  expect(v.cart).toEqual({ kahvi: 2 })
  expect(last(v)).toContain('Kaksi kahvia.')
  expect(wrapUp(v)[0]).toContain('kaksi kahvia')
})
test('"Saisinko kahvi" gets a tip about -n', () =>
  expect(wrapUp(talk('Saisinko kahvi, kiitos'))[0]).toContain('Saisinko kahvin'))
test('things can be added after "anything else?"', () =>
  expect(talk('kahvi', 'yksi pulla').cart).toEqual({ kahvi: 1, pulla: 1 }))
test('something not understood changes nothing', () => {
  const v = talk('one coffee please')
  expect(v.stage).toBe('order')
  expect(v.cart).toEqual({})
  expect(last(v)).toBe('Anteeksi, mitä saisi olla?')
  expect(talk('ei kahvia').cart).toEqual({})
})
test('asking again repeats the question', () => {
  expect(last(talk('Hei!'))).toBe('Mitä saisi olla?')
  expect(last(talk('kahvi', 'anteeksi, uudestaan?'))).toBe('Tuleeko muuta?')
  expect(last(talk('kahvi', 'ei', 'paljonko se maksaa?'))).toBe('Kaksi euroa. Kortilla vai käteisellä?')
})
test('asking the price means you have finished ordering', () =>
  expect(talk('kahvi', 'Paljonko se maksaa?').stage).toBe('pay'))
test('at most three tips', () =>
  expect(wrapUp(talk('kaksi kahvi', 'kaksi tee', 'kaksi pulla', 'kaksi mehu')).length).toBe(3))
test('every task can be completed as written', () => {
  for (const t of TASKS) {
    const v = talk(t.example, 'ei', t.pay === 'card' ? 'kortilla' : 'käteisellä')
    expect(v.cart).toEqual(t.cart)
    expect(v.paid).toBe(t.pay)
    expect(v.slips).toEqual([])
  }
})
