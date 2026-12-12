import { cardInfo, cardName } from './cards.ts'
import type { Card } from './cards.ts'
import { currentStop } from './route.ts'
import { difficulties, scaling, spirits } from './spirits.ts'
import { shuffled } from './random.ts'
import type { Battle, Feedback, Run } from './types.ts'

export const HAND_LIMIT = 8
export const ECHO_AT = 5
export const FIRELIGHT = 3

export function restore(run: Run, amount: number) {
  const actual = Math.min(run.maxHp - run.hp, amount)
  run.hp += actual
  return actual
}

function log(b: Battle, text: string) {
  b.log.unshift(`第 ${b.turn} 回合　${text}`)
  if (b.log.length > 24) b.log.pop()
}

function draw(run: Run, count: number) {
  const b = run.battle!
  for (let i = 0; i < count && b.hand.length < HAND_LIMIT; i++) {
    if (b.draw.length === 0) {
      if (b.discard.length === 0) break
      b.draw = shuffled(run, b.discard)
      b.discard.length = 0
    }
    b.hand.push(b.draw.pop()!)
  }
}

export function beginBattle(run: Run) {
  const stop = currentStop(run)
  const id = stop.spirit!
  const first = run.chapter === 0 && run.path.length === 1
  const later = stop.type === 'fight' && run.path.length > 3
  const tutorial = first && id === 'wolf'
  const base = spirits[id].health * (first ? 1 : scaling[run.chapter].hp)
  const maxHp = Math.round(base * difficulties[run.difficulty].hp * (later ? 1.13 : 1))
  run.phase = 'battle'
  const r = run.relics
  const b: Battle = {
    id, hp: maxHp, maxHp, shield: 0, power: later ? 1 : 0,
    turn: 1, move: run.stats.defeated.includes(id) ? run.path.length % spirits[id].moves.length : 0,
    fury: false, burn: 0, weak: 0, vulnerable: 0,
    energy: FIRELIGHT + Number(r.includes('lamp')), moon: r.includes('moon') ? 2 : 0,
    hand: [], discard: [], faded: [], draw: tutorial ? shuffled(run, run.deck.slice(5)) : shuffled(run, run.deck),
    playerPower: Number(r.includes('drum')) + (stop.type !== 'fight' && r.includes('mask') ? 2 : 0),
    playerShield: r.includes('ice') ? 11 : 0, playerWeak: 0, playerFrail: 0,
    nextEnergy: 0, nextShield: 0, armor: 0, reflect: 0, played: 0,
    usedFire: false, hitOnce: false, echoed: false, log: [],
  }
  if (tutorial) b.draw.push(...run.deck.slice(0, 5).reverse())
  run.battle = b
  run.stats.turns++
  draw(run, 5 + Number(r.includes('crane')))
}

export function intent(run: Run) {
  const b = run.battle!
  const foe = spirits[b.id]
  const moves = b.fury ? foe.fury! : foe.moves
  const move = moves[b.move % moves.length]
  const factor = run.chapter === 0 && run.path.length === 1 ? 1 : scaling[run.chapter].attack
  const value = move.hit ? Math.round(move.hit * factor * difficulties[run.difficulty].attack) + b.power : 0
  const damage = Math.floor(value * (b.weak ? .75 : 1))
  const hits = move.times || 1
  const total = damage * hits
  const details: string[] = []
  if (total) details.push(`造成 ${hits > 1 ? hits + ' 次 ' : ''}${damage} 点伤害`)
  if (move.shield) details.push(`获得 ${move.shield} 点护盾`)
  if (move.power) details.push(`力量 +${move.power}`)
  if (move.heal) details.push(`回复 ${move.heal} 点生命`)
  if (move.weak) details.push(`使你虚弱 ${move.weak} 回合`)
  if (move.frail) details.push(`使你脆弱 ${move.frail} 回合`)
  if (move.drain) details.push('按你损失的生命治疗自身')
  if (move.purge) details.push('清除自身不利状态')
  return {
    ...move, damage, hits, total,
    amount: total ? damage + (hits > 1 ? '×' + hits : '') : move.shield || move.heal || '+' + move.power,
    text: details.join('，') + '。',
  }
}

function deal(run: Run, damage: number, pierce = false) {
  const b = run.battle!
  const blocked = pierce ? 0 : Math.min(damage, b.shield)
  b.shield -= blocked
  const actual = Math.min(b.hp, damage - blocked)
  b.hp -= actual
  run.stats.damage += actual
  return actual
}

function resolve(run: Run, card: Card, echo: boolean, feedback: Feedback) {
  const b = run.battle!
  const spec = cardInfo(card)
  const r = run.relics
  if (spec.shield) {
    const block = Math.floor(spec.shield * (b.playerFrail ? .75 : 1))
    b.playerShield += block
    feedback.shield = (feedback.shield || 0) + block
  }
  if (spec.hit !== undefined) {
    const bonus = spec.bonus || 0
    let base = spec.hit + b.playerPower
    switch (card.id) {
      case 'chase': if (b.usedFire) base += bonus; break
      case 'mirror': base += b.playerShield; break
      case 'dawn': if (b.hp <= b.maxHp / 2) base += bonus; break
      case 'crows': base += bonus * b.played; break
      case 'crescent': if (echo) base += bonus; break
      case 'fan': base += b.burn * bonus; break
      case 'thunder': b.shield = 0; break
    }
    for (let i = 0; i < (spec.times || 1); i++) {
      const hit = base + (r.includes('leaf') && !b.hitOnce ? 3 : 0)
      const adjusted = Math.floor(hit * (b.vulnerable ? 1.5 : 1) * (b.playerWeak ? .75 : 1))
      feedback.damage = (feedback.damage || 0) + deal(run, adjusted)
      b.hitOnce = true
    }
  }
  if (spec.burn) b.burn += spec.burn + (r.includes('lotus') ? 2 : 0)
  if (spec.heal) feedback.heal = (feedback.heal || 0) + restore(run, spec.heal)
  b.weak += spec.weak || 0
  b.vulnerable += spec.vulnerable || 0
  b.playerPower += spec.power || 0
  b.energy += spec.energy || 0
  b.reflect += spec.reflect || 0
  b.nextEnergy += spec.nextEnergy || 0
  b.nextShield += spec.nextShield || 0
  b.armor += spec.armor || 0
  if (spec.draw) draw(run, spec.draw)
}

export function playCard(run: Run, uid: number): Feedback {
  const b = run.battle!
  const index = b.hand.findIndex(c => c.uid === uid)
  if (index < 0) return { kind: 'magic', error: '这张牌已不在手中' }
  const card = b.hand[index]
  const spec = cardInfo(card)
  if (spec.cost > b.energy) return { kind: 'magic', error: '灯火不足' }
  b.energy -= spec.cost
  b.hand.splice(index, 1)
  b.moon = (b.moon + 1) % ECHO_AT
  const echo = b.moon === 0
  const feedback: Feedback = { kind: spec.hit !== undefined ? 'attack' : spec.shield ? 'guard' : 'magic', echo }
  resolve(run, card, echo, feedback)
  if (echo) {
    resolve(run, card, true, feedback)
    if (run.relics.includes('chime') && !b.echoed) b.energy++
    run.stats.echoes++
    b.echoed = true
  }
  b.played++
  run.stats.played++
  if (card.id === 'fire') b.usedFire = true
  if (run.relics.includes('scroll') && b.played === 3) draw(run, 1)
  // Resolve all draws before placing the played card into the discard pile.
  if (spec.fade) b.faded.push(card)
  else b.discard.push(card)
  const result = [
    (echo ? '月映 · ' : '') + cardName(card),
    feedback.damage !== undefined && `伤害 ${feedback.damage}`,
    feedback.shield && `护盾 +${feedback.shield}`,
    feedback.heal && `回复 ${feedback.heal}`,
    spec.burn && `灼烧 ${b.burn}`,
  ].filter(Boolean)
  log(b, result.join('　'))
  return feedback
}

// The damage forecast and auto-player use the actual rule implementation on a copy.
// Individual cards are immutable for the duration of a battle.
export function copyCombat(run: Run): Run {
  const b = run.battle!
  return {
    ...run, stats: { ...run.stats },
    battle: { ...b, hand: [...b.hand], draw: [...b.draw], discard: [...b.discard], faded: [...b.faded], log: [...b.log] },
  }
}

export function endTurn(run: Run): Feedback {
  const b = run.battle!
  const move = intent(run)
  const feedback: Feedback = { kind: 'enemy' }
  if (b.burn) {
    feedback.damage = deal(run, b.burn, true)
    log(b, `灼烧　伤害 ${feedback.damage}`)
    b.burn = Math.max(0, b.burn - 2)
    if (!b.hp) return feedback
  }
  b.shield = move.shield || 0
  b.power += move.power || 0
  if (move.purge) b.weak = b.vulnerable = b.burn = 0
  if (move.heal) b.hp = Math.min(b.maxHp, b.hp + move.heal)

  if (move.total > 0) {
    const blocked = Math.min(move.total, b.playerShield)
    b.playerShield -= blocked
    const lost = Math.min(run.hp, move.total - blocked)
    run.hp -= lost
    feedback.lost = lost
    if (move.drain) b.hp = Math.min(b.maxHp, b.hp + lost)
    log(b, `${spirits[b.id].name} · ${move.name}　抵挡 ${blocked}　失去 ${lost} 生命`)
    if (!run.hp && run.relics.includes('flask') && !run.revived) {
      feedback.heal = restore(run, 24)
      run.revived = true
      feedback.text = '还魂葫芦 · 生命 +24'
    }
    if (!run.hp) return feedback
    if (b.reflect) {
      feedback.damage = (feedback.damage || 0) + deal(run, b.reflect, true)
      log(b, `松针　反伤 ${b.reflect}`)
      if (!b.hp) return feedback
    }
  } else log(b, spirits[b.id].name + ' · ' + move.text)
  b.weak = Math.max(0, b.weak - 1)
  b.vulnerable = Math.max(0, b.vulnerable - 1)
  b.playerWeak = Math.max(0, b.playerWeak - 1) + (move.weak || 0)
  b.playerFrail = Math.max(0, b.playerFrail - 1) + (move.frail || 0)
  b.playerShield = b.armor + b.nextShield + (run.relics.includes('mirror') ? Math.min(b.playerShield, 6) : 0)
  b.energy = FIRELIGHT + b.nextEnergy
  b.played = b.reflect = b.nextEnergy = b.nextShield = 0
  b.usedFire = b.echoed = b.hitOnce = false
  b.move++
  // Never silently change a telegraphed move halfway through the player's turn.
  if (!b.fury && spirits[b.id].fury && b.hp <= b.maxHp / 2) {
    b.fury = true
    b.move = 0
    feedback.text = '守关者 · 异变'
  }
  b.discard.push(...b.hand)
  b.hand = []
  b.turn++
  run.stats.turns++
  draw(run, 5 + Number(run.relics.includes('crane')))
  return feedback
}
