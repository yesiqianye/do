// Headless playtest. The greedy policy values only the next card.
// The planning policy can compare different play orders within a single turn.
import { pathToFileURL } from 'node:url'
import { cardInfo, cardPrice } from '../src/game/cards.ts'
import type { Card, CardId } from '../src/game/cards.ts'
import { act, issue, newRun, RELIC_PRICE, removable, REMOVE_PRICE } from '../src/game/run.ts'
import { copyCombat, intent, playCard } from '../src/game/combat.ts'
import { options } from '../src/game/route.ts'
import { stories } from '../src/game/events.ts'
import type { Difficulty } from '../src/game/spirits.ts'
import type { Action, Run } from '../src/game/types.ts'

const ratings: Record<CardId, number> = {
  fire: 1, paper: 2, chase: 4, breeze: 6, ember: 6, lotus: 7, light: 10, glow: 5,
  tide: 7, ridge: 7, pine: 6, mirror: 8, feather: 8, dawn: 5, twins: 5, bell: 6,
  dusk: 7, knot: 8, rain: 9, ice: 9, spring: 9, crows: 6, stars: 9, crescent: 7,
  seal: 9, mist: 6, mask: 8, petals: 6, amber: 9, fan: 6, stag: 8, thunder: 7,
}

function rating(run: Run, card: Card) {
  let score = ratings[card.id] + Number(card.plus) * 1.6
  if (card.id === 'fan' && run.deck.some(c => cardInfo(c).burn)) score += 3
  if (card.id === 'mirror' && run.relics.includes('mirror')) score += 2
  return score
}

function evaluate(run: Run) {
  const b = run.battle!
  const incoming = intent(run).total
  const damage = Math.max(0, incoming - b.playerShield)
  if (b.hp <= b.burn) return 10000 + run.hp * 3 + (!b.hp ? 3 : 0)
  if (damage >= run.hp) return -2000 - damage
  return (run.hp - damage) * 1.9 - b.hp - b.burn * 1.35
    + b.playerPower * 4 + b.armor * 4 + b.nextShield * .57 + b.nextEnergy * 5
    + Math.min(2, b.vulnerable) * 3 + Math.min(2, b.weak) * 2
    + (incoming ? b.reflect : 0) + b.hand.length * .48 + b.energy * .36 + b.played * .85
}

function findPlay(run: Run, depth: number, limit: { remaining: number }): { score: number; uid?: number } {
  const b = run.battle!
  let best: { score: number; uid?: number } = { score: evaluate(run) }
  if (b.hp <= b.burn || !depth || limit.remaining-- <= 0) return best
  const tried = new Set<string>()
  for (const card of b.hand) {
    const key = card.id + card.plus
    if (cardInfo(card).cost > b.energy || tried.has(key)) continue
    tried.add(key)
    const next = copyCombat(run)
    playCard(next, card.uid)
    const score = findPlay(next, depth - 1, limit).score
    if (score > best.score) best = { score, uid: card.uid }
  }
  return best
}

export function choose(run: Run, depth = 3): Action {
  switch (run.phase) {
    case 'battle': {
      const { uid } = findPlay(run, depth, { remaining: 100 })
      return uid ? { type: 'play', uid } : { type: 'end' }
    }
    case 'map': {
      const available = options(run.route, run.path)
      const values = {
        fight: run.deck.length < 13 ? 8 : 4,
        elite: run.hp > run.maxHp * .78 ? 9 : 2,
        rest: run.hp < run.maxHp * .6 ? 13 : 7,
        event: 6, shop: run.coins >= RELIC_PRICE ? 10 : 3, boss: 100,
      }
      const score = (row: number) => values[run.route[run.path.length][row].type]
      return { type: 'travel', row: [...available].sort((a, b) => score(b) - score(a))[0] }
    }
    case 'reward': {
      const best = [...run.reward!.choices].sort((a, b) => rating(run, b) - rating(run, a))[0]
      return { type: 'claim', uid: rating(run, best) > (run.deck.length >= 17 ? 7 : 5) ? best.uid : undefined }
    }
    case 'event': {
      const choices = stories[run.seenEvents.at(-1)!].choices
      let index = 0, high = -Infinity
      choices.forEach((c, i) => {
        if (issue(run, c)) return
        const value = Math.min(c.life || 0, run.maxHp - run.hp) * 1.5 + (c.coins || 0) * .17
          + (c.upgrade || 0) * 5 + (c.maxHp || 0) + (c.relic ? 17 : 0)
          + (c.remove ? 5 : 0) + (c.card ? ratings[c.card] + Number(c.plus || false) * 2 : 0)
        if (value > high) { high = value; index = i }
      })
      return { type: 'event', index }
    }
    case 'shop': {
      const shop = run.shop!
      if (shop.relic && run.coins >= RELIC_PRICE) return { type: 'relic' }
      const card = [...shop.cards].filter(c => cardPrice(c) <= run.coins).sort((a, b) => rating(run, b) - rating(run, a))[0]
      if (card && rating(run, card) > 7) return { type: 'buy', uid: card.uid }
      const remove = run.deck.find(c => c.id === 'fire' && !c.plus && removable(run, c))
      if (remove && !shop.removed && run.coins >= REMOVE_PRICE) return { type: 'remove', uid: remove.uid }
      return { type: 'leave' }
    }
    case 'rest': {
      const best = run.deck.filter(c => !c.plus).sort((a, b) => rating(run, b) - rating(run, a))[0]
      return run.hp >= run.maxHp * .70 && best ? { type: 'upgrade', uid: best.uid } : { type: 'rest' }
    }
    default: throw new Error('The voyage has already ended')
  }
}

export function simulate(seed: string, depth: number, difficulty: Difficulty) {
  const r = newRun(seed, difficulty)
  let steps = 0
  while (r.phase !== 'loss' && r.phase !== 'win') {
    if (++steps > 1500) throw new Error('Turn limit: ' + seed)
    const action = choose(r, depth)
    const result = act(r, action)
    if (result.error) throw new Error(`${seed} ${JSON.stringify(action)}: ${result.error}`)
  }
  return r
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = Number(process.argv[2] ?? 50)
  const depth = Number(process.argv[3] ?? 3)
  const difficulty = Number(process.argv[4] ?? 0) as Difficulty
  const firstSeed = Number(process.argv[5] ?? 0)
  const results = Array.from({ length: count }, (_, i) => simulate('FERRY' + (i + firstSeed), depth, difficulty))
  const wins = results.filter(r => r.phase === 'win')
  const mean = (fn: (r: Run) => number) => +(wins.reduce((sum, r) => sum + fn(r), 0) / wins.length).toFixed(1)
  const deaths: Record<string, number> = {}
  for (const r of results.filter(r => r.phase === 'loss')) {
    const id = r.battle!.id
    deaths[id] = (deaths[id] || 0) + 1
  }
  console.log(JSON.stringify({ count, depth, difficulty, wins: wins.length, deaths,
    reach: [1, 2, 3].map(i => results.filter(r => r.stats.cleared >= i * 8).length),
    wonAverages: { turns: mean(r => r.stats.turns), cards: mean(r => r.stats.played), battles: mean(r => r.stats.battles),
      health: mean(r => r.hp), deck: mean(r => r.deck.length), relics: mean(r => r.relics.length) },
    winSeeds: wins.slice(0, 3).map(r => r.seed) }, null, 2))
}
