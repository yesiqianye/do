import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync } from 'node:fs'
import { art } from '../src/art.ts'
import { cardIds, cardInfo, cardPrice, relics, relicIds } from '../src/game/cards.ts'
import { HAND_LIMIT, intent } from '../src/game/combat.ts'
import { stories } from '../src/game/events.ts'
import { makeRoute, options, stops } from '../src/game/route.ts'
import { act, issue, MIN_DECK, newRun, RELIC_PRICE, removable, REMOVE_PRICE, restAmount } from '../src/game/run.ts'
import { emptySave, progress, validRun } from '../src/game/save.ts'
import { areas, spiritIds } from '../src/game/spirits.ts'
import type { Action, Run } from '../src/game/types.ts'
import { choose, simulate } from '../tools/balance.ts'

const jsonCopy = <T,>(obj: T): T => JSON.parse(JSON.stringify(obj))

test('all playable encounters, cards, relics and map icons have their own local artwork', () => {
  const artwork = [
    ...cardIds.map(id => 'cards/' + cardInfo({ id, plus: false }).art),
    ...relicIds.map(id => 'relics/' + relics[id].art),
    ...[...spiritIds, 'fox', 'jump', 'rise', 'sit', 'crouch'].map(id => 'spirits/' + id),
    ...Object.keys(stops).map(id => 'tokens/' + id),
    ...areas.flatMap(a => [a.scene + '-phone', a.scene + '-bg', a.chart, a.rest]),
    ...stories.map(story => story.scene),
    'title-bg', 'mobile-bg', 'wide-bg', 'tablet-bg', 'dawn-bg', 'shop', 'title-mark',
    'frame', 'red', 'ink', 'lantern', 'leaf', 'draw', 'discard',
  ]
  assert.equal(new Set(artwork).size, artwork.length)
  for (const file of artwork) assert.ok(existsSync('public/' + art(file)), file)
})

test('every route has eight connected stops per chapter, no unreachable nodes or dead ends', () => {
  const starts = new Set()
  const routes = new Set()
  for (let i = 0; i < 200; i++) {
    for (const [chapter, area] of areas.entries()) {
      const route = makeRoute('ROUTE' + i, chapter)
      assert.deepEqual(route, makeRoute('ROUTE' + i, chapter))
      assert.equal(route.length, 8)
      assert.equal(route[0][0].type, 'fight')
      assert.equal(route[7][0].spirit, area.boss)
      if (chapter === 0) {
        starts.add(route[0][0].spirit)
        routes.add(JSON.stringify(route))
      }
      let reachable = new Set(options(route, []))
      for (const [column, nodes] of route.entries()) {
        assert.deepEqual(reachable, new Set(nodes.keys()))
        const next = new Set<number>()
        for (const node of nodes) {
          assert.equal(node.next.length > 0, column < 7)
          for (const row of node.next) next.add(row)
        }
        reachable = next
      }
    }
  }
  assert.equal(starts.size, 3)
  assert.ok(routes.size > 190)
})

function checkRun(r: Run) {
  assert.ok(validRun(r))
  assert.ok(r.hp > 0 && r.hp <= r.maxHp)
  assert.ok(r.coins >= 0)
  assert.ok(r.deck.length >= MIN_DECK)
  assert.equal(new Set(r.relics).size, r.relics.length)
  assert.equal(new Set(r.deck.map(c => c.uid)).size, r.deck.length)
  assert.equal(r.stats.cleared, r.chapter * 8 + r.path.length - Number(!['map', 'reward'].includes(r.phase)))
  if (r.phase === 'battle') {
    const b = r.battle!
    const ids = [...b.draw, ...b.hand, ...b.discard, ...b.faded].map(c => c.uid)
    assert.deepEqual(ids.sort(), r.deck.map(c => c.uid).sort())
    assert.ok(b.hp > 0 && b.hp <= b.maxHp && b.energy >= 0)
    assert.ok(b.moon >= 0 && b.moon < 5 && b.hand.length <= HAND_LIMIT)
    assert.doesNotMatch(intent(r).text, /undefined|NaN/)
  }
  if (r.phase === 'reward') {
    const offered = r.reward!.choices
    assert.equal(offered.length, 3)
    assert.equal(new Set(offered.map(c => c.id)).size, 3)
  }
  if (r.phase === 'map') assert.ok(options(r.route, r.path).length)
}

test('saving and resuming after every single action gives identical complete journeys', () => {
  const phases = new Set<string>()
  const decisions = new Set<string>()
  for (const seed of ['FERRY1', 'FERRY3', 'FERRY5']) {
    const expected = simulate(seed, 3, 0)
    let r = newRun(seed)
    let save = progress(emptySave(), r)
    for (let turn = 0; turn < 1500 && save.run; turn++) {
      r = jsonCopy(save.run)
      checkRun(r)
      phases.add(r.phase)
      const action = choose(r)
      decisions.add(action.type)
      const feedback = act(r, action)
      assert.equal(feedback.error, undefined)
      save = progress(save, r)
    }
    assert.deepEqual(jsonCopy(r), jsonCopy(expected))
    phases.add(r.phase)
    assert.equal(save.run, undefined)
    assert.equal(save.journal.attempts, 1)
    assert.equal(save.journal.wins, Number(r.phase === 'win'))
    assert.equal(save.journal.history[0].seed, seed)
    if (r.phase === 'win') {
      assert.equal(r.stats.cleared, 24)
      for (const area of areas) assert.ok(r.stats.defeated.includes(area.boss))
    }
  }
  assert.deepEqual(phases, new Set(['battle', 'map', 'reward', 'event', 'shop', 'rest', 'win', 'loss']))
  assert.deepEqual(decisions, new Set(['play', 'end', 'travel', 'claim', 'event', 'rest', 'upgrade', 'buy', 'relic', 'remove', 'leave']))
})

function rejectWithoutChanges(run: Run, action: Action) {
  const before = structuredClone(run)
  assert.ok(act(run, action).error)
  assert.deepEqual(run, before)
}

test('leaving the route, duplicate claims, overspending and repeated removal are rejected', () => {
  const r = newRun('FERRY1')
  rejectWithoutChanges(r, { type: 'travel', row: 0 })
  while (r.phase === 'battle') act(r, choose(r))
  const coins = r.coins
  const reward = r.reward!
  rejectWithoutChanges(r, { type: 'claim', uid: -1 })
  act(r, { type: 'claim' })
  assert.equal(r.coins, coins + reward.skipped)
  rejectWithoutChanges(r, { type: 'claim', uid: reward.choices[0].uid })
  rejectWithoutChanges(r, { type: 'travel', row: 9 })
  const shop = r.route[1].findIndex(n => n.type === 'shop')
  assert.notEqual(shop, -1)
  act(r, { type: 'travel', row: shop })
  const card = r.shop!.cards[0]
  const buy: Action = { type: 'buy', uid: card.uid }
  r.coins = 0
  rejectWithoutChanges(r, buy)
  rejectWithoutChanges(r, { type: 'relic' })
  r.coins = cardPrice(card) + RELIC_PRICE + REMOVE_PRICE
  act(r, buy)
  rejectWithoutChanges(r, buy)
  act(r, { type: 'relic' })
  rejectWithoutChanges(r, { type: 'relic' })
  act(r, { type: 'remove', uid: r.deck[0].uid })
  assert.equal(r.coins, 0)
  r.coins = REMOVE_PRICE
  rejectWithoutChanges(r, { type: 'remove', uid: r.deck[0].uid })
})

test('a tiny deck still has a permanent damage source and every story has an affordable way out', () => {
  const r = newRun('FERRY1')
  r.hp = 1
  r.coins = 0
  r.relics = [...relicIds]
  r.deck.forEach(c => { c.id = 'paper'; c.plus = true })
  r.deck[0].id = 'glow'
  r.deck[1].id = 'fire'
  assert.ok(!removable(r, r.deck[1]))
  assert.ok(removable(r, r.deck[0]))
  r.deck = r.deck.slice(0, MIN_DECK)
  assert.ok(!r.deck.some(c => removable(r, c)))
  for (const story of stories) {
    assert.ok(story.choices.some(c => !issue(r, c)), story.title)
  }
})

test('higher difficulty keeps route and card order but strengthens the foe and lowers healing', () => {
  const runs = ([0, 1, 2] as const).map(level => newRun('FERRY1', level))
  for (const i of [1, 2]) {
    const a = runs[i - 1], b = runs[i]
    assert.deepEqual(a.route, b.route)
    assert.deepEqual(a.battle!.draw, b.battle!.draw)
    assert.ok(a.battle!.maxHp < b.battle!.maxHp)
    assert.ok(intent(a).total < intent(b).total)
    assert.ok(restAmount(a) > restAmount(b))
  }
})
