import type { Card, RelicId } from './cards.ts'
import type { Difficulty, SpiritId } from './spirits.ts'
import type { Route } from './route.ts'

export interface Battle {
  id: SpiritId
  turn: number
  move: number
  fury: boolean
  hp: number
  maxHp: number
  shield: number
  power: number
  burn: number
  weak: number
  vulnerable: number
  energy: number
  moon: number
  hand: Card[]
  draw: Card[]
  discard: Card[]
  faded: Card[]
  playerShield: number
  playerPower: number
  playerWeak: number
  playerFrail: number
  nextEnergy: number
  nextShield: number
  armor: number
  reflect: number
  played: number
  usedFire: boolean
  hitOnce: boolean
  echoed: boolean
  log: string[]
}

export interface Reward {
  choices: Card[]
  coins: number
  relic?: RelicId
  healed: number
  skipped: number
}
export interface Shop {
  cards: Card[]
  relic?: RelicId
  removed: boolean
}

export type Phase = 'battle' | 'reward' | 'map' | 'event' | 'shop' | 'rest' | 'win' | 'loss'

export interface Run {
  seed: string
  difficulty: Difficulty
  rng: number
  chapter: number
  route: Route
  path: number[]
  phase: Phase
  deck: Card[]
  uid: number
  relics: RelicId[]
  revived: boolean
  hp: number
  maxHp: number
  coins: number
  seenEvents: number[]
  battle?: Battle
  reward?: Reward
  shop?: Shop
  stats: {
    played: number
    echoes: number
    turns: number
    battles: number
    elites: number
    cleared: number
    damage: number
    defeated: SpiritId[]
  }
}

export type Action =
  | { type: 'travel'; row: number }
  | { type: 'play'; uid: number }
  | { type: 'end' }
  | { type: 'claim'; uid?: number }
  | { type: 'event'; index: number }
  | { type: 'rest' }
  | { type: 'upgrade'; uid: number }
  | { type: 'buy'; uid: number }
  | { type: 'relic' }
  | { type: 'remove'; uid: number }
  | { type: 'leave' }

export interface Feedback {
  kind: 'attack' | 'guard' | 'magic' | 'enemy' | 'travel' | 'buy'
  echo?: boolean
  damage?: number
  lost?: number
  shield?: number
  heal?: number
  text?: string
  error?: string
}
