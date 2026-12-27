import { answer, expect, onward, playPhrases, right, say, step, tap, test } from './fixtures.ts'

test('listen in shows text after the first answer', async ({ learner: page }) => {
  await step(page, /^Listen in/)
  await expect(page.getByText('Kaksi kahvia ja yksi pulla')).toBeVisible()
  await tap(page, 'Two coffees and a bun')
  await tap(page, 'Everyday speech')
  await expect(page.getByText('Kaks kahvia ja yks pulla')).toBeVisible()
  await tap(page, 'English')
  await expect(page.getByText('Two coffees and one bun, please.')).toBeVisible()
  await tap(page, 'By card')
  await onward(page, 'Next: phrases')
  await expect(page.getByRole('heading', { name: 'Ordering one thing' })).toBeVisible()
})

test('phrases, from first card to last', async ({ learner: page }) => {
  await step(page, /^Phrases/)
  await playPhrases(page)
  await onward(page, 'Next: one coffee, two coffees')
  await expect(page.getByRole('heading', { name: 'One coffee, two coffees' })).toBeVisible()
})

test('pattern accepts missing dots as almost', async ({ learner: page }) => {
  await step(page, /^One coffee/)
  await tap(page, 'The word gets a new ending')
  await tap(page, 'One more')
  await expect(page.getByRole('paragraph').filter({ hasText: /^kaksi kahvia$/ })).toBeVisible()
  await tap(page, 'Try it yourself')
  await answer(page, 'kahvia')
  await right(page)
  for (const w of ['korvapuusti', 'pullaa']) {
    await tap(page, 'Next')
    await answer(page, w)
  }
  await tap(page, 'Next')
  await answer(page, 'teeta')
  await expect(page.getByText('Almost. Mind the dots.')).toBeVisible()
  await tap(page, 'This looks wrong')
  await page.getByLabel(/What looks wrong/).fill('Is this natural?')
  await tap(page, 'Save')
  await tap(page, 'Next')
  await onward(page, 'Next: train your ear')
  await onward(page, 'Next: order from the barista')
  await page.goto('/reports')
  await expect(page.getByText('Is this natural?')).toBeVisible()
})

test('the barista repeats, corrects and gives tips', async ({ learner: page }) => {
  await step(page, /^Order from the barista/)
  await say(page, 'one coffee')
  await expect(page.getByText('Anteeksi, mitä saisi olla?').first()).toBeVisible()
  await tap(page, 'Help me')
  await expect(page.getByText('Saisinko kahvin ja pullan?')).toBeVisible()
  await say(page, 'Yksi kahvi ja yksi pulla, kiitos')
  await say(page, 'ei muuta')
  await expect(page.getByText('Viisi euroa.').first()).toBeVisible()
  await say(page, 'kortilla')
  await expect(page.getByText('You got exactly what you wanted.')).toBeVisible()
  await tap(page, 'Order something else')
  await say(page, 'kaksi kahvi kiitos')
  await expect(page.getByText('Kaksi kahvia. Tuleeko muuta?').first()).toBeVisible()
  await say(page, 'ei')
  await say(page, 'kortilla')
  await expect(page.getByText('After kaksi, kahvi becomes kahvia')).toBeVisible()
  await onward(page, 'Next: quick round')
})

const means: Record<string, string> = {
  'Could I have a coffee?': 'Saisinko kahvin?',
  'Anything else?': 'Tuleeko muuta?',
  'Nothing else, thanks.': 'Ei muuta, kiitos.',
  'Two coffees, please.': 'Kaksi kahvia, kiitos.',
  'By card or in cash?': 'Kortilla vai käteisellä?',
  'By card, please.': 'Kortilla, kiitos.',
  'How much is it?': 'Paljonko se maksaa?',
  'What would you like?': 'Mitä saisi olla?',
}
test('quick round, twice', async ({ learner: page }) => {
  await step(page, /^Quick round/)
  for (const start of ['Start', 'Go again']) {
    await tap(page, start)
    for (let k = 0; k < 8; k++) await tap(page, means[await page.locator('h1').innerText()]!)
  }
  await expect(page.getByText('Round 2')).toBeVisible()
  await onward(page, 'Next: order a real coffee')
})

test('the mission can be ticked', async ({ learner: page }) => {
  await step(page, /^Order a real coffee/)
  await expect(page.getByText('Voidaanko puhua suomea?')).toBeVisible()
  await tap(page, 'I did it')
  await expect(page.getByRole('button', { name: 'Done! Tap to undo' })).toBeVisible()
})
