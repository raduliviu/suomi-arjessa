import { expect, test } from 'vite-plus/test'
import { checkAnswer } from '../src/lib/answer.ts'

const cases: [string, string[], string][] = [
  ['kaksi kahvia', ['kaksi kahvia'], 'correct'],
  ['KAKSI  kahvia! ', ['kaksi kahvia'], 'correct'],
  ['paljonko se maksaa', ['Paljonko se maksaa?'], 'correct'],
  ['Kortilla kiitos', ['Kortilla, kiitos.'], 'correct'],
  ['neljä'.normalize('NFD'), ['neljä'], 'correct'],
  ['kaksi teeta', ['kaksi teetä'], 'almost'],
  ['kaksi kahvi', ['kaksi kahvia'], 'wrong'],
  ['tuli', ['tuuli'], 'wrong'],
  ['', ['tee'], 'wrong'],
  ['kaks mehua', ['kaksi mehua', 'kaks mehua'], 'correct'],
]
test.each(cases)('%s against %j is %s', (input, accepted, want) => {
  expect(checkAnswer(input, accepted)).toBe(want)
})
