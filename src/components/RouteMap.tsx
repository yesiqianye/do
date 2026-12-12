import { useEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { options, stops } from '../game/route'
import type { Stop } from '../game/route'
import { areas, spirits } from '../game/spirits'
import type { Run } from '../game/types'
import { art, Heading, IconButton, Motes, vars } from './Common'
import '../styles/map.css'

function position(col: number, row: number, count: number) {
  return {
    x: col * 100 / 7,
    y: count === 1 ? 50 : count === 3 ? row * 50 : 13 + row * 74,
  }
}
function describe(stop: Stop) {
  const { name, hint } = stops[stop.type]
  return { name, hint, title: stop.spirit ? name + ' · ' + spirits[stop.spirit].name : name }
}

export function RouteMap({ run, travel }: { run: Run; travel?: (row: number) => void }) {
  const [focus, setFocus] = useState<Stop>()
  const { route, path } = run
  const open = options(route, path)
  const available = (i: number, row: number) => i === path.length && open.includes(row)
  const step = path.length === 8 ? 8 : path.length + 1
  const edges = route.flatMap((column, i) => column.flatMap((node, j) => node.next.map(next => {
    const { x: x1, y: y1 } = position(i, j, column.length)
    const { x: x2, y: y2 } = position(i + 1, next, route[i + 1].length)
    const m = (x1 + x2) * .5
    const used = path[i] === j && path[i + 1] === next
    const front = path[i] === j && available(i + 1, next)
    return {
      key: `${i}-${j}-${next}`,
      desktop: `M ${x1} ${y1} C ${m} ${y1}, ${m} ${y2}, ${x2} ${y2}`,
      mobile: `M ${y1} ${100-x1} C ${y1} ${100-m}, ${y2} ${100-m}, ${y2} ${100-x2}`,
      state: used ? 'past' : front ? 'open' : i < path.length ? 'off' : '',
    }
  })))
  const highlight = focus && describe(focus)
  return <section className={`route${travel ? '' : ' readonly'}`} aria-label="行旅地图">
    <div className="backdrop"><img src={art(areas[run.chapter].chart)} alt="" /></div>
    <Motes chapter={run.chapter} />
    <div className="graph">
      {(['desktop', 'mobile'] as const).map(device =>
        <svg key={device} className={`paths ${device}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {edges.map(edge =>
            <path key={edge.key} className={edge.state} d={edge[device]} vectorEffect="non-scaling-stroke" />
          )}
        </svg>
      )}
      {route.map((column, i) => column.map((node, j) => {
        const reached = path[i] === j
        const current = reached && i === path.length - 1
        const active = available(i, j) && !!travel
        const { name, title, hint } = describe(node)
        const { x, y } = position(i, j, column.length)
        return <button key={i + '-' + j} className={`stop ${node.type}${reached ? ' reached' : ''}${current ? ' current' : ''}${active ? ' next' : ''}${i < path.length && !reached ? ' missed' : ''}`}
          style={vars({ '--x': x, '--y': y })}
          tabIndex={active ? 0 : -1} aria-disabled={!active}
          aria-label={`第 ${i + 1} 渡 · ${title}${current ? '（所在位置）' : ''}`}
          title={title + '　' + hint}
          onPointerEnter={e => e.pointerType === 'mouse' && setFocus(node)}
          onPointerLeave={() => setFocus(undefined)}
          onFocus={() => setFocus(node)} onBlur={() => setFocus(undefined)}
          onClick={() => { if (active) travel(j); else setFocus(node) }}>
          <img src={art('tokens/' + node.type)} alt="" />
          {reached && <Check aria-hidden="true" />}
          <span>{current && !travel ? '当前' : reached ? '' : name}</span>
        </button>
      }))}
    </div>
    <div className={'route-copy water-' + run.chapter}>
      <Heading>{highlight?.title ?? (travel ? '选择下一处渡口' : '行旅地图')}</Heading>
      <p>{highlight?.hint ?? (travel ? '沿亮起的航线前行' : `第 ${run.phase === 'map' ? step : path.length} 渡 / 共 8 渡 · 可点按查看详情`)}</p>
    </div>
  </section>
}

export function MapDialog({ run, onClose }: { run: Run; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog className="map-dialog" aria-label="查看行旅地图" ref={ref} onCancel={e => { e.preventDefault(); onClose() }}>
    <RouteMap run={run} />
    <IconButton label="关闭地图" onClick={onClose} className="round-button"><X /></IconButton>
  </dialog>
}
