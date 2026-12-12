import { hashSeed, pick, roll, shuffled } from './random.ts'
import { areas } from './spirits.ts'
import type { SpiritId } from './spirits.ts'

export const stops = {
  fight: { name: '战斗', hint: '击败妖怪，获得铜钱并挑选一张牌。' },
  elite: { name: '精英', hint: '更危险的敌人。胜利可额外获得信物。' },
  boss:  { name: '守关', hint: '击败守关者，穿越这片水域。' },
  shop:  { name: '商店', hint: '用铜钱购买卡牌与信物，或移除一张牌。' },
  rest:  { name: '歇脚', hint: '恢复生命，或选择一张牌进行强化。' },
  event: { name: '奇遇', hint: '随机遇见一段故事。先看代价和收获，再确定选择。' },
}
export type StopType = keyof typeof stops
export interface Stop {
  type: StopType
  next: number[]
  spirit?: SpiritId
}
export type Route = Stop[][]

/** A separate seed per chapter keeps routes stable even when a battle takes more turns. */
export function makeRoute(seed: string, chapter: number): Route {
  const state = { rng: hashSeed(seed + '/' + chapter) }
  const area = areas[chapter]
  const columns: StopType[][] = [
    ['fight'],
    shuffled<StopType>(state, ['fight', 'event', pick(state, ['event', 'shop'])]),
    shuffled<StopType>(state, ['elite', 'fight']),
    shuffled<StopType>(state, ['shop', 'event', 'rest']),
    shuffled<StopType>(state, ['fight', 'fight', 'elite']),
    shuffled<StopType>(state, ['fight', pick(state, ['shop', 'event'])]),
    roll(state) < 0.5 ? ['elite', 'rest', 'shop'] : ['event', 'rest', 'elite'],
    ['boss'],
  ]
  const normalPool: SpiritId[] = []
  let last: SpiritId | undefined
  const nextFoe = () => {
    if (!normalPool.length) {
      normalPool.push(...shuffled<SpiritId>(state, area.foes))
      if (normalPool.at(-1) === last) normalPool.reverse()
    }
    last = normalPool.pop()!
    return last
  }
  return columns.map((col, i) => {
    const n = columns[i + 1]?.length ?? 0
    const side = roll(state) < .5 ? 0 : 2
    return col.map((type, row) => {
      let next: number[] = []
      if (col.length === 1) next = Array.from({length: n}, (_, j) => j)
      else if (n === 1) next = [0]
      else if (col.length === 2) next = [row, row + 1]
      else if (n === 2) next = row === 1 ? [0, 1] : [row / 2]
      else if (row === 1) next = [1, side]
      else next = row === side ? [row] : [row, 1]
      if (type === 'fight') return { type, next, spirit: nextFoe() }
      if (type === 'elite' || type === 'boss') return { type, next, spirit: area[type] }
      return { type, next }
    })
  })
}

export function options(route: Route, path: number[]) {
  return path.length ? route[path.length - 1][path[path.length - 1]].next : [0]
}
export function currentStop(run: { route: Route; path: number[] }) {
  return run.route[run.path.length - 1]?.[run.path[run.path.length - 1]]
}
