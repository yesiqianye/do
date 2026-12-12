import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { cardInfo, cardName } from '../game/cards'
import type { Card } from '../game/cards'
import { copyCombat, playCard } from '../game/combat'
import type { Run } from '../game/types'
import { CardFace } from './Cards'
import { vars } from './Common'

interface Props {
  run: Run
  blocked: boolean
  play: (uid: number) => void
  end: () => void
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
  const drag = useRef<{ id: number; x: number; y: number; threshold: number } | null>(null)
  const skipClick = useRef(false)
  const touch = useRef(false)
  const focused = b.hand.find(c => c.uid === (selected ?? hover))
  const count = b.hand.length

  useEffect(() => {
    if (blocked) return
    function shortcut(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.defaultPrevented) return
      if (e.key === 'Escape' && selected != null) {
        e.preventDefault()
        select(undefined)
      } else if (e.code === 'Space') {
        e.preventDefault()
        end()
      } else if (/^[1-8]$/.test(e.key)) {
        const card = b.hand[Number(e.key) - 1]
        if (card) { e.preventDefault(); select(undefined); play(card.uid) }
      }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [blocked, b.hand, selected, play, end])

  function release(e: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const start = drag.current
    if (!start || e.pointerId !== start.id) return
    const button = e.currentTarget
    drag.current = null
    const moved = button.classList.contains('dragging')
    button.classList.remove('dragging', 'ready')
    button.style.removeProperty('--dx')
    button.style.removeProperty('--dy')
    const distance = Math.hypot(start.x - e.clientX, start.y - e.clientY)
    // Returning a dragged card to its starting point cancels the play, even
    // when the browser also emits a synthetic click at that point.
    if (cancelled || moved || distance > 9) {
      skipClick.current = true
      select(undefined)
      setHover(undefined)
      if (!cancelled && start.y - e.clientY >= start.threshold) play(Number(button.dataset.uid))
    }
  }

  return <>
    <div className={`hand hand-${Math.min(8, count)}`} aria-label="手牌">
      {b.hand.map((card, i) => {
        const spec = cardInfo(card)
        const position = i - (count - 1) / 2
        const selectedCard = card.uid === selected
        return <button
          key={card.uid} data-uid={card.uid}
          className={`card-button held${selectedCard ? ' selected' : ''}${b.energy < spec.cost ? ' costly' : ''}`}
          style={vars({ '--tilt': `${position * 1.68}deg`, '--step': i, '--offset': position * position })}
          aria-label={`${i + 1} · ${cardName(card)}，消耗 ${spec.cost} 点灯火，${spec.text}`}
          aria-pressed={selectedCard} aria-keyshortcuts={String(i + 1)}
          onPointerEnter={e => { if (e.pointerType === 'mouse' && !drag.current) setHover(card.uid) }}
          onPointerLeave={() => setHover(undefined)}
          onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setHover(card.uid) }}
          onBlur={() => setHover(undefined)}
          onPointerDown={e => {
            if (blocked || e.button !== 0 || !e.isPrimary) return
            skipClick.current = false
            touch.current = e.pointerType !== 'mouse'
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, threshold: Math.min(55, e.currentTarget.clientHeight * .26) }
          }}
          onPointerMove={e => {
            const start = drag.current
            if (!start || e.pointerId !== start.id) return
            const dx = e.clientX - start.x, dy = e.clientY - start.y
            if (Math.hypot(dx, dy) <= 9 && !e.currentTarget.classList.contains('dragging')) return
            const button = e.currentTarget
            button.classList.add('dragging')
            button.classList.toggle('ready', -dy >= start.threshold)
            button.style.setProperty('--dx', dx + 'px')
            button.style.setProperty('--dy', dy + 'px')
          }}
          onPointerUp={e => release(e)}
          onPointerCancel={e => release(e, true)}
          onLostPointerCapture={e => release(e, true)}
          onClick={e => {
            if (blocked || (e.detail && skipClick.current)) return
            if (e.detail && touch.current && !selectedCard) {
              setHover(undefined)
              select(card.uid)
              return
            }
            select(undefined)
            setHover(undefined)
            play(card.uid)
          }}>
          <CardFace card={card} />
        </button>
      })}
    </div>
    {focused && !blocked && <div className={`preview-tip${selected != null ? ' touch' : ''}`}>
      {selected != null && <button className="deselect" aria-label="取消选牌" onClick={() => { select(undefined); setHover(undefined) }} />}
      {selected != null && <button className="card-button magnified" aria-label={`打出${cardName(focused)}`}
        onClick={() => { select(undefined); setHover(undefined); play(focused.uid) }}><CardFace card={focused} /></button>}
      <div className="forecast">{forecast(run, focused)}
        {selected != null && <span>{b.energy < cardInfo(focused).cost ? '轻点空白处取消' : '再点一次打出'}</span>}
      </div>
    </div>}
  </>
}
