import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { newRun } from '../src/game/run.ts'
import { emptySave, progress, STORAGE_KEY } from '../src/game/save.ts'
import { stories } from '../src/game/events.ts'
import type { Run } from '../src/game/types.ts'

async function resume(page: Page, run: Run) {
  const save = progress(emptySave(), run)
  Object.assign(save.prefs, { muted: true, quick: true, motion: false })
  await page.addInitScript(({ key, value }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value)
  }, { key: STORAGE_KEY, value: JSON.stringify(save) })
  await page.goto('/')
  await page.getByRole('button', { name: '继续旅程' }).click()
}

const read = (page: Page): Promise<Run> =>
  page.evaluate(key => JSON.parse(localStorage.getItem(key)!).run, STORAGE_KEY)

async function center(el: Locator) {
  const rect = (await el.boundingBox())!
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

test('selection, cancellation and dragging a card back spend nothing', async ({ page }) => {
  await resume(page, newRun('FERRY1'))
  const before = await read(page)
  const cards = page.locator('.held')
  await cards.first().click()
  await expect(cards.first()).toHaveAttribute('aria-pressed', 'true')
  await cards.nth(1).click()
  await expect(cards.first()).toHaveAttribute('aria-pressed', 'false')
  await cards.nth(1).click()
  await expect(cards.nth(1)).toHaveAttribute('aria-pressed', 'false')

  const { x, y } = await center(cards.first())
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, 200)
  await expect(page.getByText('松开出牌', { exact: false })).toBeVisible()
  await page.mouse.move(x, y)
  await page.mouse.up()
  expect(await read(page)).toEqual(before)

  await page.mouse.down()
  await page.mouse.move(x, 200)
  await page.mouse.up()
  expect((await read(page)).stats.played).toBe(1)
  expect((await read(page)).battle!.hp).toBe(35)
})

test.describe('touch controls', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('a fast swipe cannot swallow the next tap to end the turn', async ({ page }) => {
    await resume(page, newRun('FERRY3'))
    const cards = page.locator('.held')
    const session = await page.context().newCDPSession(page)
    const swipe = async (card: Locator) => {
      const { x, y } = await center(card)
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', pos?: number) =>
        session.send('Input.dispatchTouchEvent', {
          type, touchPoints: pos == null ? [] : [{ x, y: pos, id: 1 }],
        })
      await touch('touchStart', y)
      await touch('touchMove', 240)
      await touch('touchEnd')
    }
    await cards.nth(2).tap()
    await cards.nth(2).tap()
    expect((await read(page)).stats.played).toBe(0)
    await swipe(cards.nth(2)) // 狐火
    await expect(cards).toHaveCount(4)
    await swipe(cards.first()) // 逐月
    await expect(cards).toHaveCount(3)
    await page.getByRole('button', { name: '结束回合' }).tap()
    await expect(page.getByText('第 2 回合')).toBeVisible()
    expect((await read(page)).stats.played).toBe(2)
  })

  test('an event only applies the previewed choice on confirmation', async ({ page }) => {
    const run = newRun('FERRY1')
    run.phase = 'event'
    run.seenEvents = [stories.findIndex(story => story.scene === 'twomoons')]
    run.battle = undefined
    await resume(page, run)
    const before = await read(page)
    const confirm = page.getByRole('button', { name: '确定', exact: true })
    await expect(confirm).toBeDisabled()
    await page.getByRole('button', { name: /顺流而行/ }).tap()
    const explanation = page.locator('#event-explanation')
    await expect(explanation).toContainText('弦月')
    await page.getByRole('button', { name: /伸爪捞月/ }).tap()
    await expect(explanation).toContainText('月牙坠')
    await expect(explanation).toContainText('生命 68/68 → 61/68')
    await expect(confirm).toBeInViewport({ ratio: .99 })
    expect(await read(page)).toEqual(before)
    await confirm.tap()
    const after = await read(page)
    expect(after.phase).toBe('map')
    expect(after.relics).toContain('moon')
    expect(after.hp).toBe(61)
    expect(after.deck).toEqual(before.deck)
  })
})
