import { readFileSync } from 'node:fs'
import { expect, test } from 'vite-plus/test'

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8')
/** A token's colour in light and in dark. */
const colours = (name: string): [string, string] => {
  const value = new RegExp(`--${name}: (.+);`).exec(css)?.[1]
  if (!value) throw new Error(`No colour called ${name}`)
  const found = value.match(/#[0-9a-f]+/g)!
  return [found[0]!, found[1] ?? found[0]!]
}
const luminance = (hex: string) => {
  const long = hex.length === 4 ? hex.replace(/[0-9a-f]/g, '$&$&') : hex
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(long.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high! + 0.05) / (low! + 0.05)
}

test('contrast is worked out correctly', () => {
  expect(contrast('#fff', '#000')).toBeCloseTo(21)
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
})

const onSurfaces = ['ink', 'soft', 'link', 'good', 'bad'].flatMap((t) => [
  [t, 'bg'],
  [t, 'field'],
])
test.each([...onSurfaces, ['on', 'blue'], ['on', 'night'], ['on-pink', 'pink']])(
  '%s on %s can be read',
  (text, back) => {
    const [t, b] = [colours(text!), colours(back!)]
    expect(contrast(t[0], b[0]), 'light').toBeGreaterThanOrEqual(4.5)
    expect(contrast(t[1], b[1]), 'dark').toBeGreaterThanOrEqual(4.5)
  },
)

test.each([
  ['focus', 'bg'],
  ['focus-on-blue', 'blue'],
])('the outline %s stands out on %s', (line, back) => {
  const [l, b] = [colours(line), colours(back)]
  expect(contrast(l[0], b[0]), 'light').toBeGreaterThanOrEqual(3)
  expect(contrast(l[1], b[1]), 'dark').toBeGreaterThanOrEqual(3)
})
