import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ArrowUp, Check } from 'lucide-react'
import { cardInfo, cardName } from '../game/cards'
import type { Card } from '../game/cards'
import { copyCombat, playCard } from '../game/combat'
import type { Run } from '../game/types'
import { cardMotion, cardOrigin } from '../gesture'
import type { Origin } from '../gesture'
import { CardFace } from './Cards'
import { vars } from './Common'

interface Props {
  run: Run
  blocked: boolean
  play: (uid: number) => void
  end: () => void
}

interface Drag {
  id: number
  uid: number
  origin: Origin
  button: HTMLButtonElement
  lift: number
  moved: boolean
  ready: boolean
}

function forecast(run: Run, card: Card) {
  const temp = copyCombat(run)
  const fx = playCard(temp, card.uid)
  if (fx.error) return fx.error
  const effects = [
    fx.echo && '月映',
    fx.damage != null && `伤害 ${fx.damage}`,
    fx.shield && `护盾 +${fx.shield}`,
    fx.heal && `生命 +${fx.heal}`,
    temp.battle!.burn > run.battle!.burn && `灼烧 ${temp.battle!.burn}`,
  ].filter(Boolean)
  return effects.join('  ·  ') || cardName(card)
}

export function Hand({ run, blocked, play, end }: Props) {
  const b = run.battle!
  const [selected, select] = useState<number>()
  const [hover, setHover] = useState<number>()
  const [touch, setTouch] = useState(false)
  const [dragging, setDragging] = useState<{ uid: number; line: number; ready: boolean }>()
  const hand = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const skipClick = useRef(false)
  const focused = b.hand.find(c => c.uid === (dragging?.uid ?? selected ?? hover))
  const count = b.hand.length
  const magnify = touch && selected != null

  function clear() {
    select(undefined)
    setHover(undefined)
  }

  function cancelDrag() {
    const d = drag.current
    if (!d) return
    drag.current = null
    skipClick.current = true
    d.button.style.removeProperty('--dx')
    d.button.style.removeProperty('--dy')
    if (d.button.hasPointerCapture(d.id)) d.button.releasePointerCapture(d.id)
    setDragging(undefined)
    clear()
  }

  useEffect(() => {
    function cancel() { cancelDrag() }
    // A quick drag can be treated as a fling, swallowing the next tap on
    // another control. Consume only real drags, leaving taps to native click.
    function preventFling(e: TouchEvent) {
      if (drag.current?.moved && e.cancelable) e.preventDefault()
    }
    const row = hand.current!
    row.addEventListener('touchmove', preventFling, { passive: false })
    window.addEventListener('blur', cancel)
    window.addEventListener('resize', cancel)
    return () => {
      row.removeEventListener('touchmove', preventFling)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('resize', cancel)
    }
  }, [])

  useEffect(() => {
    if (blocked) {
      cancelDrag()
      clear()
      return
    }
    function outside(e: globalThis.PointerEvent) {
      if (!magnify && e.target instanceof Element && !e.target.closest('.held')) clear()
    }
    function shortcut(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.defaultPrevented) return
      if (e.key === 'Escape' && (selected != null || drag.current)) {
        e.preventDefault()
        cancelDrag()
        clear()
      } else if (drag.current) return
      else if (e.code === 'Space') {
        e.preventDefault()
        end()
      } else if (e.key === 'ArrowUp' && selected != null) {
        e.preventDefault()
        clear()
        play(selected)
      } else if (/^[1-8]$/.test(e.key)) {
        const card = b.hand[Number(e.key) - 1]
        if (card) {
          e.preventDefault()
          setTouch(false)
          setHover(undefined)
          select(card.uid === selected ? undefined : card.uid)
        }
      }
    }
    document.addEventListener('keydown', shortcut)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', shortcut)
      document.removeEventListener('pointerdown', outside)
    }
  }, [blocked, b.hand, selected, play, end, magnify])

  function begin(e: PointerEvent<HTMLButtonElement>, uid: number) {
    if (blocked || e.button !== 0 || !e.isPrimary || drag.current) return
    skipClick.current = false
    setTouch(e.pointerType !== 'mouse')
    const button = e.currentTarget
    const top = button.parentElement!.getBoundingClientRect().top
    const rect = button.getBoundingClientRect()
    button.setPointerCapture(e.pointerId)
    drag.current = {
      id: e.pointerId, uid, button, ready: false, moved: false,
      origin: cardOrigin(e.clientX, e.clientY, top, button.offsetHeight),
      lift: rect.top + rect.height / 2 - top - button.offsetTop - button.offsetHeight / 2,
    }
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const m = cardMotion(d.origin, e.clientX, e.clientY, d.moved)
    if (!m.dragging) return
    if (!d.moved || d.ready !== m.ready) {
      d.moved = true
      d.ready = m.ready
      clear()
      setDragging({ uid: d.uid, ready: m.ready, line: d.origin.line })
    }
    d.button.style.setProperty('--dx', m.dx + 'px')
    d.button.style.setProperty('--dy', m.dy + d.lift + 'px')
  }

  function release(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const m = cardMotion(d.origin, e.clientX, e.clientY, d.moved)
    if (!m.dragging) {
      // The native click event toggles selection. It never spends a card.
      drag.current = null
      return
    }
    cancelDrag()
    const inside = e.clientX >= 0 && e.clientX < window.innerWidth && e.clientY >= 0
    if (m.ready && inside && !blocked) play(d.uid)
  }

  function lost(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id === e.pointerId) cancelDrag()
  }

  return <>
    <div ref={hand} className={`hand hand-${Math.min(8, count)}`} aria-label="手牌">
      {b.hand.map((card, i) => {
        const spec = cardInfo(card)
        const position = i - (count - 1) / 2
        const selectedCard = card.uid === selected
        const held = dragging?.uid === card.uid
        const costly = b.energy < spec.cost
        return <button
          key={card.uid} data-uid={card.uid}
          className={['card-button held', selectedCard && 'selected', costly && 'costly', held && 'dragging',
            held && dragging.ready && !costly && 'ready'].filter(Boolean).join(' ')}
          style={vars({ '--tilt': `${position * 1.68}deg`, '--step': i, '--offset': position * position })}
          aria-label={`${i + 1} · ${cardName(card)}，消耗 ${spec.cost} 点灯火，${spec.text}`}
          aria-description="点击选中或取消。向上拖过金线，松开出牌。键盘选中后按上方向键打出。"
          aria-pressed={selectedCard} aria-keyshortcuts={selectedCard ? `${i + 1} ArrowUp` : String(i + 1)}
          onPointerEnter={e => { if (e.pointerType === 'mouse' && !drag.current) setHover(card.uid) }}
          onPointerLeave={() => setHover(undefined)}
          onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setHover(card.uid) }}
          onBlur={() => setHover(undefined)}
          onPointerDown={e => begin(e, card.uid)}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={lost}
          onLostPointerCapture={lost}
          onClick={e => {
            if (blocked || drag.current || (e.detail && skipClick.current)) return
            if (!e.detail) setTouch(false)
            setHover(undefined)
            select(selectedCard ? undefined : card.uid)
          }}>
          <CardFace card={card} />
        </button>
      })}
    </div>
    {focused && !blocked && (dragging
      ? <DropGuide card={focused} run={run} line={dragging.line} ready={dragging.ready} />
      : <div className={`preview-tip${magnify ? ' touch' : ''}`}>
        {magnify && <>
          <button className="deselect" aria-label="取消选牌" onClick={clear} />
          <div className="card-button magnified" aria-hidden="true"><CardFace card={focused} /></div>
        </>}
        <div className="forecast">{forecast(run, focused)}
          {selected != null && <span>{b.energy < cardInfo(focused).cost ? '再点取消' : '上拖出牌 · 再点取消'}</span>}
        </div>
      </div>)}
  </>
}

function DropGuide({ card, run, line, ready }: { card: Card; run: Run; line: number; ready: boolean }) {
  const costly = cardInfo(card).cost > run.battle!.energy
  return <div className={`drop-guide${costly ? ' invalid' : ready ? ' ready' : ''}`} style={{ top: line }}>
    <span role="status">
      {!costly && (ready ? <Check /> : <ArrowUp />)}
      {costly ? '灯火不足' : ready ? '松开出牌' : '向上拖过金线'}
      {!costly && <small>{forecast(run, card)}</small>}
    </span>
  </div>
}
