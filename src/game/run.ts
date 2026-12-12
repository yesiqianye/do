import { cardIds, cardInfo, cardName, cardPrice, cards, relicIds, relics } from './cards.ts'
import type { Card, CardId, Rarity, RelicId } from './cards.ts'
import { beginBattle, endTurn, playCard, restore } from './combat.ts'
import { hashSeed, pick, roll, shuffled } from './random.ts'
import { currentStop, makeRoute, options } from './route.ts'
import { stories } from './events.ts'
import type { Choice } from './events.ts'
import { areas, difficulties } from './spirits.ts'
import type { Difficulty } from './spirits.ts'
import type { Action, Feedback, Run } from './types.ts'

export const RELIC_PRICE = 89
export const REMOVE_PRICE = 46
export const MIN_DECK = 6

function makeCard(run: Run, id: CardId, plus = false): Card {
  return { id, uid: ++run.uid, plus }
}

export function newRun(seed: string, difficulty: Difficulty = 0): Run {
  const run: Run = {
    seed, difficulty, rng: hashSeed(seed), chapter: 0, path: [0],
    phase: 'battle', route: makeRoute(seed, 0),
    maxHp: 68, hp: 68, coins: 56, deck: [], uid: 0,
    relics: ['jade'], revived: false, seenEvents: [],
    stats: { played: 0, echoes: 0, turns: 0, battles: 0, elites: 0, cleared: 0, damage: 0, defeated: [] },
  }
  // The wolf encounter teaches a dependable combo. The last slot varies by voyage.
  const starter: CardId[] = ['fire', 'paper', 'chase', 'fire', 'paper', 'fire', 'paper', 'fire', 'paper',
    pick(run, ['breeze', 'ember', 'pine', 'tide', 'twins', 'glow', 'dusk', 'petals'])]
  run.deck = starter.map(id => makeCard(run, id))
  beginBattle(run)
  return run
}

function chooseRelic(run: Run): RelicId | undefined {
  const pool = relicIds.filter(id => !run.relics.includes(id))
  return pool.length ? pick(run, pool) : undefined
}

function addRelic(run: Run, id: RelicId) {
  run.relics.push(id)
  if (id === 'peach') {
    run.maxHp += 12
    restore(run, 12)
  }
}

function offer(run: Run, kind: 'shop' | 'fight' | 'elite' | 'boss') {
  const result: Card[] = []
  for (let i = 0; i < 3; i++) {
    const chance = roll(run)
    let rarity: Rarity
    if (kind === 'boss') rarity = i < 2 ? '稀世' : '珍奇'
    else if (kind === 'shop') rarity = (['常见', '珍奇', '稀世'] as const)[i]
    else if (kind === 'elite') rarity = i === 0 || chance < .17 ? '稀世' : '珍奇'
    else rarity = chance < .1 ? '稀世' : (chance < .42 || i === 2) ? '珍奇' : '常见'
    const pool = cardIds.filter(id => cards[id].base.rarity === rarity && result.every(c => c.id !== id))
    const id = pick(run, pool)
    const plus = roll(run) < [.02, .12, .27][run.chapter] + (kind === 'elite' ? .15 : 0)
    result.push(makeCard(run, id, plus))
  }
  return result
}

function victory(run: Run) {
  const { type } = currentStop(run)
  if (type !== 'fight' && type !== 'elite' && type !== 'boss') throw new Error('Invalid battle reward')
  run.stats.cleared++
  run.stats.battles++
  if (type === 'elite') run.stats.elites++
  if (!run.stats.defeated.includes(run.battle!.id)) run.stats.defeated.push(run.battle!.id)
  const base = { fight: 14, elite: 26, boss: 40 }[type]
  const coins = base + Math.floor(roll(run) * 9) + (run.relics.includes('coin') ? 14 : 0)
  run.coins += coins
  const healed = restore(run, 3 + (type === 'boss' && run.chapter < 2 ? Math.round(run.maxHp * .22) : 0))
  if (type === 'boss' && run.chapter === areas.length - 1) {
    run.phase = 'win'
    return
  }
  const relic = type !== 'fight' ? chooseRelic(run) : undefined
  if (relic) addRelic(run, relic)
  run.reward = { choices: offer(run, type), coins, relic, healed, skipped: 12 }
  run.phase = 'reward'
}

function complete(run: Run) {
  if (run.phase !== 'reward') run.stats.cleared++
  run.battle = undefined
  run.reward = undefined
  run.shop = undefined
  if (run.path.length === run.route.length) {
    run.path = []
    run.chapter++
    run.route = makeRoute(run.seed, run.chapter)
  }
  run.phase = 'map'
}

const reject = (error: string): Feedback => ({ kind: 'travel', error })

function travel(run: Run, row: number): Feedback {
  if (!options(run.route, run.path).includes(row)) return reject('请选择亮起的航线')
  run.path.push(row)
  const stop = currentStop(run)
  if (stop.type === 'shop') {
    run.shop = { cards: offer(run, 'shop'), relic: chooseRelic(run), removed: false }
    run.phase = 'shop'
  } else if (stop.type === 'event') {
    let choices = stories.map((_, i) => i).filter(i => !run.seenEvents.includes(i))
    if (!choices.length) choices = stories.map((_, i) => i)
    run.seenEvents.push(pick(run, choices))
    run.phase = 'event'
  } else if (stop.type === 'rest') run.phase = 'rest'
  else beginBattle(run)
  return { kind: 'travel' }
}

export function removable(run: Run, card: Card) {
  if (run.deck.length <= MIN_DECK) return false
  return run.deck.some(c => {
    const spec = cardInfo(c)
    return c.uid !== card.uid && !spec.fade && (spec.hit !== undefined || spec.burn)
  })
}
function basicToRemove(run: Run) {
  for (const id of ['fire', 'paper', 'chase']) {
    const card = run.deck.find(c => !c.plus && c.id === id && removable(run, c))
    if (card) return card
  }
}

export function issue(run: Run, choice: Choice) {
  if (run.coins + (choice.coins || 0) < 0) return '铜钱不足'
  if (run.hp + (choice.life || 0) <= 0) return '生命不足'
  if (choice.relic && run.relics.length >= relicIds.length) return '已收集全部信物'
  if (choice.relic && choice.relic !== 'random' && run.relics.includes(choice.relic)) return '已拥有该信物'
  if (choice.remove && !basicToRemove(run)) return '没有可移除的初始牌'
  if (choice.upgrade && run.deck.filter(c => !c.plus).length < choice.upgrade) return '可强化的牌不足'
}

function chooseEvent(run: Run, index: number): Feedback {
  const choice = stories[run.seenEvents.at(-1)!].choices[index]
  if (!choice) return reject('请重新选择')
  const error = issue(run, choice)
  if (error) return reject(error)
  const effects: string[] = []
  if (choice.coins) run.coins += choice.coins
  if (choice.maxHp) {
    run.maxHp += choice.maxHp
    run.hp = Math.min(run.maxHp, run.hp + Math.max(0, choice.maxHp))
  }
  if (choice.life) restore(run, choice.life)
  if (choice.relic) {
    const id = choice.relic === 'random' ? chooseRelic(run)! : choice.relic
    addRelic(run, id)
    effects.push('获得「' + relics[id].name + '」')
  }
  if (choice.card) {
    const card = makeCard(run, choice.card, choice.plus)
    run.deck.push(card)
    effects.push('获得「' + cardName(card) + '」')
  }
  if (choice.upgrade) {
    const targets = shuffled(run, run.deck.filter(c => !c.plus)).slice(0, choice.upgrade)
    targets.forEach(c => c.plus = true)
    effects.push('强化了' + targets.map(c => '「' + cardName(c) + '」').join(''))
  }
  if (choice.remove) {
    const target = basicToRemove(run)!
    run.deck.splice(run.deck.indexOf(target), 1)
    effects.push('移除「' + cardName(target) + '」')
  }
  complete(run)
  return { kind: 'travel', text: effects.join(' · ') || choice.detail }
}

export const teaBonus = (run: Run) => run.relics.includes('tea') ? 9 : 0
export const restAmount = (run: Run) => Math.round(run.maxHp * difficulties[run.difficulty].rest) + teaBonus(run)

// This is the only entry point for mutating a voyage. Reject stale inputs before changing anything.
export function act(run: Run, action: Action): Feedback {
  if (run.phase === 'battle' && (action.type === 'play' || action.type === 'end')) {
    const fx = action.type === 'play' ? playCard(run, action.uid) : endTurn(run)
    if (!run.hp) run.phase = 'loss'
    else if (!run.battle!.hp) victory(run)
    return fx
  }
  if (run.phase === 'map' && action.type === 'travel') return travel(run, action.row)
  if (run.phase === 'reward' && action.type === 'claim') {
    const reward = run.reward!
    const card = reward.choices.find(c => c.uid === action.uid)
    if (action.uid != null && !card) return reject('无效的卡牌')
    if (card) run.deck.push(card)
    else run.coins += reward.skipped
    complete(run)
    return { kind: 'travel', text: card ? '获得「' + cardName(card) + '」' : `铜钱 +${reward.skipped}` }
  }
  if (run.phase === 'event' && action.type === 'event') return chooseEvent(run, action.index)
  if (run.phase === 'rest') {
    if (action.type === 'rest') {
      const amount = restore(run, restAmount(run))
      complete(run)
      return { kind: 'travel', text: amount ? `生命 +${amount}` : '精神饱满' }
    }
    if (action.type === 'upgrade') {
      const target = run.deck.find(c => c.uid === action.uid && !c.plus)
      if (!target) return reject('此牌无法强化')
      target.plus = true
      restore(run, teaBonus(run))
      complete(run)
      return { kind: 'travel', text: '强化了「' + cardName(target) + '」' }
    }
  }
  if (run.phase === 'shop') {
    const shop = run.shop!
    if (action.type === 'leave') {
      complete(run)
      return { kind: 'travel' }
    }
    if (action.type === 'buy') {
      const card = shop.cards.find(c => c.uid === action.uid)
      if (!card) return reject('这张牌已经售出')
      const price = cardPrice(card)
      if (run.coins < price) return reject('铜钱不足')
      run.coins -= price
      run.deck.push(card)
      shop.cards.splice(shop.cards.indexOf(card), 1)
      return { kind: 'buy', text: '购得「' + cardName(card) + '」' }
    }
    if (action.type === 'relic' && shop.relic) {
      if (run.coins < RELIC_PRICE) return reject('铜钱不足')
      const id = shop.relic
      run.coins -= RELIC_PRICE
      addRelic(run, id)
      shop.relic = undefined
      return { kind: 'buy', text: '购得「' + relics[id].name + '」' }
    }
    if (action.type === 'remove' && !shop.removed) {
      const card = run.deck.find(c => c.uid === action.uid)
      if (!card || !removable(run, card)) return reject('需保留至少 6 张牌和一种持续伤害手段')
      if (run.coins < REMOVE_PRICE) return reject('铜钱不足')
      run.coins -= REMOVE_PRICE
      shop.removed = true
      run.deck.splice(run.deck.indexOf(card), 1)
      return { kind: 'buy', text: '移除「' + cardName(card) + '」' }
    }
  }
  return reject('当前无法进行此操作')
}
