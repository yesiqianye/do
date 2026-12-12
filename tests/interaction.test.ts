import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cardInfo, cardName, relicIds, relics } from '../src/game/cards.ts'
import { stories } from '../src/game/events.ts'
import { act, describeChoice, issue, newRun } from '../src/game/run.ts'
import { cardMotion, cardOrigin } from '../src/gesture.ts'

test('a tap, sideways movement, or a drag back into the hand cannot play a card', () => {
  const start = cardOrigin(250, 700, 550, 230)
  assert.equal(start.line, 550)
  assert.equal(cardMotion(start, 250, 700, false).dragging, false)
  assert.equal(cardMotion(start, 256, 694, false).dragging, false)
  assert.equal(cardMotion(start, 380, 695, false).ready, false)
  assert.equal(cardMotion(start, 249, 551, true).ready, false)
  assert.equal(cardMotion(start, 249, 550, true).ready, true)
  assert.equal(cardMotion(start, 249, 300, false).ready, true)
  const back = cardMotion(start, 250, 700, true)
  assert.ok(back.dragging && !back.ready)
})

test('a lifted card still requires a deliberate upward drag', () => {
  const large = cardOrigin(80, 440, 480, 340)
  assert.equal(large.line, 388)
  const small = cardOrigin(40, 180, 180, 90)
  assert.equal(small.line, 156)
  assert.equal(cardMotion(small, 40, 164, false).ready, false)
  assert.equal(cardMotion(small, 40, 155, false).ready, true)
})

function atStory(index: number) {
  const r = newRun('FERRY1')
  r.phase = 'event'
  r.seenEvents = [index]
  r.battle = undefined
  r.hp = r.maxHp - 3
  return r
}

test('every event preview leaves the seed and inventory intact and agrees with settlement', () => {
  for (const [storyIndex, story] of stories.entries()) {
    for (const [index, option] of story.choices.entries()) {
      const r = atStory(storyIndex)
      assert.equal(issue(r, option), undefined)
      const before = structuredClone(r)
      const preview = describeChoice(r, option)
      assert.ok(preview.name && preview.effect, option.label)
      assert.doesNotMatch(preview.effect, /undefined|NaN|回复 -/)
      assert.deepEqual(r, before)
      const action = { type: 'event', index } as const
      assert.ok(!act(r, action).error)
      assert.equal(r.phase, 'map')
      const settled = structuredClone(r)
      assert.ok(act(r, action).error)
      assert.deepEqual(r, settled)

      assert.equal(r.coins, before.coins + (option.coins ?? 0))
      if (option.coins) assert.ok(preview.changes.includes(`铜钱 ${before.coins} → ${r.coins}`))
      if (option.life || option.maxHp) {
        const bonus = r.relics.includes('peach') ? 12 : 0
        const change = `生命 ${before.hp}/${before.maxHp} → ${r.hp - bonus}/${r.maxHp - bonus}`
        assert.ok(preview.changes.some(text => text.endsWith(change)), option.label)
      }
      if (option.card) {
        const added = r.deck.at(-1)!
        assert.equal(added.id, option.card)
        assert.equal(added.plus, !!option.plus)
        assert.ok(preview.name.includes(cardName(added)))
        const spec = cardInfo(added)
        assert.ok(preview.name.includes(`${spec.cost} 灯火`))
        assert.ok(preview.effect.includes(spec.text.replace(' 消散', '')))
        if (spec.fade) assert.ok(preview.effect.includes('每场只能打出一次'))
      }
      if (option.relic) {
        assert.equal(r.relics.length, before.relics.length + 1)
        if (option.relic === 'random') {
          assert.ok(preview.effect.includes(`${relicIds.length - before.relics.length} 件信物`))
        } else {
          assert.equal(r.relics.at(-1), option.relic)
          assert.ok(preview.effect.includes(relics[option.relic].text))
        }
      }
      if (option.upgrade) {
        assert.equal(r.deck.filter(c => c.plus).length, option.upgrade)
        assert.ok(preview.effect.includes(`强化 ${option.upgrade} 张`))
      }
      if (option.remove) {
        const removed = before.deck.find(c => !r.deck.some(card => card.uid === c.uid))!
        assert.ok(preview.name.includes(cardName(removed)))
        assert.ok(preview.effect.includes(`${r.deck.length} 张`))
      }
    }
  }
})

test('limited healing, maximum health, random relics and unaffordable choices are explicit', () => {
  const r = atStory(0)
  const [trade, pay, heal] = stories[0].choices
  assert.match(describeChoice(r, heal).effect, /实际回复 3 点/)
  r.hp = r.maxHp
  assert.deepEqual(describeChoice(r, heal).changes, ['生命已满'])
  r.relics = relicIds.filter(id => id !== 'peach')
  assert.equal(describeChoice(r, trade).changes[0], '抽取前生命 68/68 → 62/68')
  act(r, { type: 'event', index: 0 })
  assert.deepEqual([r.hp, r.maxHp], [74, 80])

  const poor = atStory(0)
  poor.coins = 0
  poor.hp = 6
  const before = structuredClone(poor)
  assert.equal(issue(poor, trade), '生命不足')
  assert.equal(issue(poor, pay), '铜钱不足')
  for (const index of [0, 1, 99]) {
    assert.ok(act(poor, { type: 'event', index }).error)
    assert.deepEqual(poor, before)
  }
})
