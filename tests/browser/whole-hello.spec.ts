import { answer, build, expect, onward, right, say, tap, test } from './fixtures.ts'

const typed: Record<string, string> = {
  'Hello!': 'moi',
  'Good morning!': 'huomenta',
  neighbour: 'naapuri',
  'he or she': 'hän',
  'See you!': 'nähdään',
}
const built: Record<string, string[]> = {
  "I'm Alex.": ['minä', 'olen', 'Alex'],
  'Nice to meet you!': ['hauska', 'tavata'],
  "I'm from Canada.": ['olen', 'kotoisin', 'Kanadasta'],
  'I speak a little Finnish.': ['puhun', 'vähän', 'suomea'],
  'Fine, thanks. And you?': ['kiitos', 'hyvää', 'entä', 'sinulle'],
  'Are you Anna?': ['oletko', 'sinä', 'Anna'],
  "I'm not Anna.": ['en', 'ole', 'Anna'],
  "Sorry, I don't understand.": ['anteeksi', 'en', 'ymmärrä'],
  'Can you speak more slowly?': ['voitko', 'puhua', 'hitaammin'],
}
const means: Record<string, string> = {
  'Mikä sinun nimesi on?': "What's your name?",
  'Mistä sinä olet kotoisin?': 'Where are you from?',
  'Puhutko suomea?': 'Do you speak Finnish?',
  'Mitä kuuluu?': 'How are you?',
}

test('a guest finishes the whole of Hello!', async ({ guest: page }) => {
  await page.goto('/today')
  await page.getByRole('link', { name: 'Start' }).click()
  await expect(page.getByText('Alex has just moved in')).toBeVisible()
  await tap(page, 'A neighbour')
  await tap(page, 'Canada')
  await onward(page, 'Next: phrases')

  const main = page.getByRole('main')
  for (let k = 1; k <= 38; k++) {
    await expect(page.getByRole('progressbar', { name: `${k} of 38` })).toBeVisible()
    const heading = (await main.getByRole('heading', { level: 2 }).count())
      ? await main.getByRole('heading', { level: 2 }).innerText()
      : ''
    const asked = heading.replace('Say it in Finnish: ', '')
    if (heading === 'What does this mean?') await tap(page, means[await main.locator('.big').innerText()]!)
    else if (typed[asked]) await answer(page, typed[asked])
    else if (built[asked]) await build(page, ...built[asked])
    else if (asked === 'Bye!') {
      await page.getByRole('button', { name: 'hei', exact: true }).first().click()
      await page.getByRole('button', { name: 'hei', exact: true }).last().click()
      await tap(page, 'Check')
    } else expect(heading).toBe('')
    if (heading) await right(page)
    await tap(page, 'Next')
  }
  await onward(page, 'Next: am, are, is')

  await tap(page, 'Who it is about')
  await tap(page, 'we are')
  await expect(page.getByText('me olemme Kanadasta')).toBeVisible()
  await tap(page, 'Try it yourself')
  for (const w of ['olen', 'olet', 'on']) {
    await answer(page, w)
    await right(page)
    await tap(page, 'Next')
  }
  // The next rule is explained before it is tried.
  await expect(page.getByRole('heading', { level: 1, name: 'Saying not' })).toBeVisible()
  await expect(page.getByText('he eivät ole')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Saying not' })).toBeVisible()
  await tap(page, 'Try it yourself')
  for (const w of ['en ole', 'ei ole']) {
    await answer(page, w)
    await right(page)
    await tap(page, 'Next')
  }
  await build(page, 'en', 'puhu', 'ruotsia')
  await right(page)
  await tap(page, 'Next')
  await tap(page, 'Try it yourself')
  await answer(page, 'Oletko')
  await expect(page.getByText('Oletko sinä Anna?')).toBeVisible()
  await tap(page, 'Next')
  await answer(page, 'ymmarratko')
  await expect(page.getByText('Almost. Mind the dots.')).toBeVisible()
  await tap(page, 'Next')
  await build(page, 'puhutko', 'suomea')
  await tap(page, 'Next')
  await build(page, 'onko', 'hän', 'naapuri')
  await right(page)
  await tap(page, 'Next')
  await onward(page, 'Next: meet the neighbours')

  for (const line of ['Joo, olen. Minä olen Sam.', 'Olen kotoisin Ruotsista.', 'Puhun vähän suomea.', 'Nähdään!'])
    await say(page, line)
  await expect(page.getByText('Hauska tavata, Sam! Minä olen Anna. Mistä sinä olet kotoisin?').first()).toBeVisible()
  await expect(page.getByText('Nothing to fix. Hyvää työtä!')).toBeVisible()
  await tap(page, 'Meet someone else')
  await say(page, 'minä ei ole')
  await say(page, 'Sam')
  await say(page, 'Kiitos, hyvää. Entä sinulle?')
  await say(page, 'Hei hei')
  await expect(page.getByText('With minä, "not" is en: minä en ole.')).toBeVisible()
  await onward(page, 'Next: quick round')
  await expect(page.getByText('8 phrases you already know.')).toBeVisible()

  await page.goto('/words/review')
  await expect(page.getByText('Nothing to review right now.')).toBeVisible()
  await page.goto('/path')
  await expect(page.getByRole('link', { name: /1\. Hello!/ })).toContainText('4 of 6')
})

test('rules come back in review, with new sentences', async ({ guest: page }) => {
  await page.goto('/chapters/hello/pattern')
  await tap(page, 'Who it is about')
  await tap(page, 'Try it yourself')
  await tap(page, "I don't remember")
  await expect(page.getByText('Minä olen Alex.')).toBeVisible()
  await page.clock.install({ time: Date.now() + 5 * 60_000 })
  await page.goto('/words')
  await expect(page.getByText('1 to review')).toBeVisible()
  await page.getByRole('link', { name: 'Review' }).click()
  await expect(page.getByRole('heading', { name: 'We are from Canada.' })).toBeVisible()
  await answer(page, 'olemme')
  await right(page)
  await expect(page.getByText('After me, the ending is -mme: olemme.')).toBeVisible()
  // Answering changes the saved rule, but not the question on screen.
  await expect(page.getByRole('heading', { name: 'We are from Canada.' })).toBeVisible()
  await tap(page, 'Next')
  await expect(page.getByText('All caught up. Hyvää työtä!')).toBeVisible()
})
