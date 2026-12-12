import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cardIds, cardInfo } from '../src/game/cards.ts'
import type { CardId } from '../src/game/cards.ts'
import { beginBattle, copyCombat, endTurn, HAND_LIMIT, intent, playCard } from '../src/game/combat.ts'
import { act, newRun } from '../src/game/run.ts'
import type { Run } from '../src/game/types.ts'

const example = () => newRun('FERRY1')

function hand(r: Run, ...ids: CardId[]) {
  const b = r.battle!
  b.hand = ids.map(id => ({ id, uid: ++r.uid, plus: false }))
}

const play = (r: Run, index = 0) => act(r, { type: 'play', uid: r.battle!.hand[index].uid })

test('initial wolf, fire/chase combo and rejection of invalid or unaffordable cards', () => {
  const r = example()
  const b = r.battle!
  assert.equal(b.id, 'wolf')
  assert.equal(intent(r).total, 9)
  assert.deepEqual(b.hand.map(c => c.id), ['fire', 'paper', 'chase', 'fire', 'paper'])
  const id = b.hand[0].uid
  assert.equal(play(r).damage, 7)
  assert.equal(play(r, 1).damage, 18)
  assert.equal(b.hp, 17)
  assert.equal(b.energy, 0)
  const before = structuredClone(r)
  assert.ok(act(r, { type: 'play', uid: id }).error)
  assert.ok(play(r).error)
  assert.deepEqual(r, before)
})

test('the fifth play echoes across turns, paying its cost and discarding exactly once', () => {
  const r = example()
  const b = r.battle!
  hand(r, 'paper', 'paper', 'paper')
  for (let i = 0; i < 3; i++) play(r)
  assert.equal(b.playerShield, 18)
  assert.equal(act(r, { type: 'end' }).lost, 0)
  assert.equal(b.playerShield, 0)
  assert.equal(b.moon, 3)
  assert.equal(b.energy, 3)
  hand(r, 'fire', 'chase')
  b.hp = b.maxHp = 60
  play(r)
  const fx = play(r)
  assert.equal(fx.echo, true)
  assert.equal(fx.damage, 36)
  assert.equal(b.moon, 0)
  assert.equal(b.discard.length, 5)
  assert.equal(b.energy, 0)
  assert.equal(r.stats.played, 5)
  assert.equal(r.stats.echoes, 1)
})

test('forecasting normal and upgraded cards uses actual resolution without changing the run or the next draw', () => {
  for (const id of cardIds) for (const plus of [false, true]) {
    const r = example()
    hand(r, id, 'fire')
    const b = r.battle!
    const c = b.hand[0]
    c.plus = plus
    assert.doesNotMatch(cardInfo(c).text, /undefined|[{}]|NaN/)
    b.hp = b.maxHp = 300
    b.burn = 3
    b.shield = 4
    b.playerShield = 5
    b.moon = 4
    b.usedFire = true
    r.hp -= 20
    b.discard.push(...b.draw.splice(0))
    const start = structuredClone(r)
    const preview = copyCombat(r)
    const predicted = playCard(preview, c.uid)
    assert.deepEqual(r, start)
    assert.equal(predicted.error, undefined)
    assert.deepEqual(playCard(r, c.uid), predicted)
    assert.deepEqual(r, preview)
    assert.equal(b.faded.includes(c), !!cardInfo(c).fade)
    assert.equal(b.discard.includes(c), !cardInfo(c).fade)
    assert.ok(!b.hand.includes(c) && b.hand.length <= HAND_LIMIT)
  }
})

test('draw limit, reshuffle and temporary exhaust never clone or erase a card', () => {
  const r = example()
  const b = r.battle!
  r.relics.push('crane')
  b.hand[0].id = 'stars'
  b.hand[0].plus = true
  b.hand.push(b.draw.pop()!)
  b.moon = 4
  play(r)
  assert.equal(b.hand.length, HAND_LIMIT)
  assert.equal(b.faded.length, 1)
  act(r, { type: 'end' })
  assert.equal(b.energy, 5)
  assert.equal(b.hand.length, 6)
  assert.ok(b.hand.every(c => c.id !== 'stars'))
  const ids = [...b.hand, ...b.draw, ...b.discard, ...b.faded].map(c => c.uid).sort((a, b) => a - b)
  assert.deepEqual(ids, r.deck.map(c => c.uid))
})

test('cross-card effects, multi-hit modifiers and stacked guard use the correct order', () => {
  const r = example()
  const b = r.battle!
  r.relics.push('leaf', 'mirror')
  b.hp = 120
  b.playerPower = 1
  b.vulnerable = 1
  b.playerFrail = 1
  b.shield = 6
  hand(r, 'twins', 'mirror', 'mist')
  assert.equal(play(r).damage, 12 + 7 - 6)
  assert.equal(play(r).damage, 6)
  assert.equal(b.playerShield, 3)
  play(r)
  assert.equal(b.playerShield, 6)
  assert.equal(act(r, { type: 'end' }).lost, 3)
  assert.equal(b.playerShield, 5)
  assert.equal(b.vulnerable + b.playerFrail, 0)
  b.playerShield = 22
  assert.equal(intent(r).total, 10)
  act(r, { type: 'end' })
  assert.equal(b.playerShield, 6)
})

test('burn is resolved before enemy action, bypasses shields and can trigger rewards once', () => {
  const r = example()
  const b = r.battle!
  hand(r, 'petals')
  r.relics.push('lotus')
  r.hp = 1
  b.hp = 5
  b.shield = 30
  play(r)
  const fx = act(r, { type: 'end' })
  assert.equal(fx.damage, 5)
  assert.equal(fx.lost, undefined)
  assert.equal(r.phase, 'reward')
  assert.equal(r.hp, 4)
  const before = structuredClone(r)
  assert.ok(act(r, { type: 'end' }).error)
  assert.deepEqual(before, r)
})

test('boss crosses half health without changing the advertised attack until the next turn', () => {
  const r = example()
  r.path = Array(8).fill(0)
  beginBattle(r)
  const b = r.battle!
  assert.equal(b.id, 'stag')
  const expected = intent(r).total
  b.hp = Math.floor(b.maxHp / 2) + 1
  hand(r, 'fire')
  play(r)
  assert.equal(b.fury, false)
  assert.equal(intent(r).total, expected)
  assert.equal(endTurn(r).lost, expected)
  assert.equal(b.fury, true)
  assert.equal(intent(r).hits, 3)
})

test('a flask rescues the traveler once, then death ends the journey', () => {
  const r = example()
  r.relics.push('flask')
  r.hp = 1
  act(r, { type: 'end' })
  assert.equal(r.revived, true)
  assert.equal(r.phase, 'battle')
  assert.equal(r.hp, 24)
  r.hp = 1
  act(r, { type: 'end' })
  assert.equal(r.phase, 'loss')
  assert.equal(r.hp, 0)
})
