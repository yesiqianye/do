import { cardInfo } from './game/cards.ts'
import { options } from './game/route.ts'
import { areas } from './game/spirits.ts'
import type { Run } from './game/types.ts'

export const art = (id: string) => `./art/${id}.avif`

const requested = new Set<string>()

// Let the current scene finish painting first. No wait or loading gate is
// required to play, and slow connections can keep loading strictly on demand.
export function prepareArt(active?: Run, saved?: Run) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (connection?.saveData || connection?.effectiveType?.includes('2g')) return
  const r = active ?? saved
  const { scene, chart } = areas[r?.chapter ?? 0]
  const portrait = matchMedia('(orientation: portrait)').matches
  const background = scene + (portrait ? '-phone' : '-bg')
  const ids: string[] = []

  if (!active && (!saved || saved.phase === 'battle')) {
    const cards = saved?.battle?.hand.map(c => 'cards/' + cardInfo(c).art) ?? ['cards/0', 'cards/1', 'cards/2']
    ids.push(background, 'spirits/fox', 'spirits/' + (saved?.battle?.id ?? 'wolf'),
      'frame', ...cards, 'lantern', 'draw', 'discard', 'relics/0', 'relics/1',
      'spirits/jump', 'spirits/crouch', 'spirits/sit', 'spirits/rise')
  } else if (r?.phase === 'map') {
    ids.push(chart)
    for (const row of options(r.route, r.path)) {
      const stop = r.route[r.path.length][row]
      if (stop.spirit) ids.push(background, 'spirits/' + stop.spirit)
      if (stop.type === 'rest') ids.push(areas[r.chapter].rest)
      if (stop.type === 'shop') ids.push('shop')
    }
  } else if (r?.phase === 'battle' && r.battle?.turn === 1) {
    ids.push(chart)
    if (r.path.length === r.route.length) ids.push(areas[r.chapter + 1]?.chart ?? 'dawn-bg')
  }

  const pending = [...new Set(ids)].filter(id => !requested.has(id))
  if (!pending.length) return
  const handle = window.setTimeout(() => {
    for (const id of pending) {
      const image = new Image()
      requested.add(id)
      image.onerror = () => requested.delete(id)
      image.fetchPriority = 'low'
      image.src = art(id)
    }
  }, 400)
  return () => window.clearTimeout(handle)
}
