import { expect, test } from 'vite-plus/test'
import { returnTo } from '../src/lib/return-to.ts'

test.each(['/words', '/chapters/cafe/phrases', '/'])('%s is kept', (path) => expect(returnTo(path)).toBe(path))
test.each([
  undefined,
  42,
  '',
  'words',
  'https://evil.example',
  '//evil.example',
  '/\\evil.example',
  '/\t/evil.example',
  '/.//evil.example',
  '/sign-in',
  '/sign-in?returnTo=/words',
])('%j leads to Today', (value) => expect(returnTo(value)).toBe('/today'))
