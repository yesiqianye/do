import { cardInfo } from '../game/cards'
import type { Card, CardId } from '../game/cards'
import { art } from './Common'
import '../styles/cards.css'

export type Face = { id: CardId; plus: boolean }

export function CardFace({ card }: { card: Face }) {
  const spec = cardInfo(card)
  const dense = spec.text.length > 20
  return <div className={`card-face${card.plus ? ' enhanced' : ''}`}>
    <img className="card-paint" src={art('cards/' + spec.art)} alt="" draggable={false} />
    <img className="card-frame" src={art('frame')} alt="" draggable={false} />
    <span className="card-cost">{spec.cost}</span>
    <strong>{spec.name}{card.plus && <sup>+</sup>}</strong>
    <span className={dense ? 'rules dense' : 'rules'}>{spec.text}</span>
  </div>
}

export function DeckGrid({ deck, choose, enabled, showPlus = false }: {
  deck: Card[]
  choose?: (card: Card) => void
  enabled?: (card: Card) => boolean
  showPlus?: boolean
}) {
  return <div className="deck-grid">
    {deck.map(c => {
      const face = <CardFace card={showPlus ? { ...c, plus: true } : c} />
      return choose ? <button type="button" key={c.uid} className="card-button" onClick={() => choose(c)}
        disabled={enabled && !enabled(c)}>{face}</button>
        : <div className="card-button" key={c.uid}>{face}</div>
    })}
  </div>
}

export function CardWindow() {
  // A normalized, scalable opening matching the gilt scrollwork of the printed frame.
  return <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
    <defs><clipPath id="card-window" clipPathUnits="objectBoundingBox" clipRule="evenodd">
      <path fillRule="evenodd" clipRule="evenodd" d="M0 0H1V1H0Z M.032 .09Q.043 .066 .076 .064L.101 .052L.153 .048L.18 .025L.24 .022L.29 .038L.33 .021L.68 .021L.711 .038L.77 .021L.828 .024L.856 .052L.917 .061L.952 .073L.968 .098L.968 .419Q.889 .394 .858 .438Q.773 .438 .798 .47Q.758 .478 .711 .47C.64 .45 .6 .506 .49 .475Q.405 .451 .297 .471Q.234 .481 .192 .465Q.202 .444 .14 .438Q.103 .397 .032 .426Z" />
    </clipPath></defs>
  </svg>
}
