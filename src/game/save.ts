import type { Preferences } from '../audio.ts'
import type { Run } from './types.ts'
import { cardIds, relicIds } from './cards.ts'
import type { CardId, RelicId } from './cards.ts'
import type { Difficulty, SpiritId } from './spirits.ts'
import { areas, spiritIds } from './spirits.ts'

export interface RecordEntry {
  seed: string
  chapter: number
  cleared: number
  difficulty: Difficulty
  turns: number
  win: boolean
  foe: SpiritId
}
export interface Journal {
  cards: CardId[]
  relics: RelicId[]
  spirits: SpiritId[]
  history: RecordEntry[]
  wins: number
  attempts: number
}
export interface Save {
  version: 1
  prefs: Preferences
  journal: Journal
  run?: Run
}

export const STORAGE_KEY = 'nightferry.v1'

export function emptySave(): Save {
  return {
    version: 1,
    prefs: { muted: false, music: 35, effects: 65, motion: true, quick: false },
    journal: { cards: [], relics: [], spirits: [], history: [], wins: 0, attempts: 0 },
  }
}

export function progress(previous: Save, run: Run): Save {
  const end = run.phase === 'win' || run.phase === 'loss'
  const old = previous.journal
  const add = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])]
  const journal = {
    ...old,
    cards: add(old.cards, run.deck.map(c => c.id)),
    relics: add(old.relics, run.relics),
    spirits: add(old.spirits, run.stats.defeated),
  }
  if (end) {
    journal.attempts++
    if (run.phase === 'win') journal.wins++
    journal.history = [{
      seed: run.seed, chapter: run.chapter, cleared: run.stats.cleared,
      difficulty: run.difficulty, win: run.phase === 'win',
      turns: run.stats.turns, foe: run.battle!.id,
    }, ...old.history].slice(0, 12)
  }
  return { ...previous, journal, run: end ? undefined : run }
}

export function validRun(r: Run) {
  if (!r || !areas[r.chapter] || ![0, 1, 2].includes(r.difficulty) || typeof r.seed !== 'string'
      || !r.stats || !Number.isInteger(r.rng) || !Array.isArray(r.stats.defeated)
      || !Array.isArray(r.path) || !Array.isArray(r.route) || r.route.length !== 8
      || !r.route.every(col => Array.isArray(col) && col.every(node => node && Array.isArray(node.next)))
      || !r.path.every((row, index) => !!r.route[index]?.[row]) || !Array.isArray(r.seenEvents)
      || !(r.hp > 0 && r.hp <= r.maxHp) || !Array.isArray(r.deck) || !r.deck.length
      || !r.deck.every(c => c && cardIds.includes(c.id)) || !Array.isArray(r.relics)
      || !r.relics.every(id => relicIds.includes(id))) return false
  switch (r.phase) {
    case 'battle':
      return !!r.battle && spiritIds.includes(r.battle.id)
        && [r.battle.hand, r.battle.draw, r.battle.discard, r.battle.faded].every(pile =>
          Array.isArray(pile) && pile.every(c => c && cardIds.includes(c.id)))
    case 'reward': return !!r.reward?.choices?.length && !!r.battle
    case 'shop': return Array.isArray(r.shop?.cards)
    case 'event': return r.seenEvents.length > 0
    case 'map': return r.path.length < r.route.length
    case 'rest': return true
    default: return false
  }
}

export function readSave(): Save {
  try {
    const json = localStorage.getItem(STORAGE_KEY)
    if (!json) return emptySave()
    const result: Save = JSON.parse(json)
    if (result.version !== 1 || !result.prefs || !result.journal) return emptySave()
    const { history, cards, relics, spirits } = result.journal
    if (![history, cards, relics, spirits].every(Array.isArray)) return emptySave()
    if (result.run && !validRun(result.run)) result.run = undefined
    return result
  } catch { return emptySave() }
}

export function storeSave(save: Save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save))
    return true
  } catch { return false }
}
