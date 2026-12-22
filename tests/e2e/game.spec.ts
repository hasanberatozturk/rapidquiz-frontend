import { expect, test, type Page } from '@playwright/test'

async function startGame(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Python' }).click()
  await page.getByRole('button', { name: 'Başla' }).click()
  await expect(page).toHaveURL(/\/q\/0$/)
}

test('category, 20 questions, nickname, leaderboard', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))

  await startGame(page)
  for (let position = 0; position < 20; position++) {
    await expect(page).toHaveURL(new RegExp(`/q/${position}$`))
    const choice = page.locator('button.choice:enabled').nth(position % 4)
    await choice.waitFor()
    await page.waitForTimeout(150) // Faster than 100 ms counts as cheating.
    await choice.click()
    await expect(page.locator('button.choice.correct')).toHaveCount(1)
  }

  await expect(page).toHaveURL(/\/result$/)
  await page.getByLabel('Takma adın').fill('<b>')
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Yalnızca harf')
  await page.getByLabel('Takma adın').fill('E2E Ayşe')
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()

  await expect(page).toHaveURL(/\/leaderboard\/python$/)
  await expect(page.locator('tr.mine, [data-test=own-rank]')).toHaveCount(1)
  expect(problems).toEqual([])
})

test('back, typed addresses and reload stay on the current question', async ({ page }) => {
  await startGame(page)
  await page.locator('button.choice:enabled').first().click()
  await expect(page).toHaveURL(/\/q\/1$/)

  await page.goBack()
  await expect(page).toHaveURL(/\/q\/1$/)

  await page.goto(page.url().replace('/q/1', '/q/9'))
  await expect(page).toHaveURL(/\/q\/1$/)
  await expect(page.locator('button.choice')).toHaveCount(4)
})

test('an unanswered question closes itself', async ({ page }) => {
  await startGame(page)
  await expect(page.getByText('Süre doldu')).toBeVisible({ timeout: 7000 })
  await expect(page).toHaveURL(/\/q\/1$/)
})
