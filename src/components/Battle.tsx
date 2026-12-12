import { ChevronsUp, Flame, HeartPulse, Shield, ShieldHalf, Zap } from 'lucide-react'
import { cardInfo } from '../game/cards'
import { intent } from '../game/combat'
import { areas, spirits } from '../game/spirits'
import type { Action, Battle as Encounter, Feedback, Run } from '../game/types'
import type { Inspect } from './Hud'
import { art, BrushButton, Motes, vars } from './Common'
import { Hand } from './Hand'
import '../styles/battle.css'

export interface Effect extends Feedback { serial: number }
export type Dispatch = (action: Action) => void

export function Scenery({ chapter }: { chapter: number }) {
  const scene = areas[chapter].scene
  return <>
    <picture className="backdrop arena-art">
      <source media="(orientation: portrait)" srcSet={art(scene + '-phone')} />
      <img alt="" src={art(scene + '-bg')} fetchPriority="high" />
    </picture>
    <Motes chapter={chapter} />
  </>
}

function Status({ b, player }: { b: Encounter; player: boolean }) {
  const power = player ? b.playerPower : b.power
  const weak = player ? b.playerWeak : b.weak
  const debuff = player ? b.playerFrail : b.vulnerable
  return <span className="statuses">
    {!player && b.burn > 0 && <span className="burn"><Flame />{b.burn}</span>}
    {power > 0 && <span><ChevronsUp />{power}</span>}
    {weak > 0 && <span className="negative">虚弱 {weak}</span>}
    {debuff > 0 && <span className="negative">{player ? '脆弱' : '易伤'} {debuff}</span>}
    {player && b.reflect > 0 && <span>反伤 {b.reflect}</span>}
    {player && b.armor > 0 && <span><ShieldHalf />{b.armor}</span>}
    {player && b.nextShield > 0 && <span>下回合 盾 +{b.nextShield}</span>}
    {player && b.nextEnergy > 0 && <span><Zap />+{b.nextEnergy}</span>}
  </span>
}

function Actor({ run, player, inspect, effect }: { run: Run; player: boolean; inspect: Inspect; effect?: Effect }) {
  const b = run.battle!
  const name = player ? '小白' : spirits[b.id].name
  const { hp, maxHp } = player ? run : b
  const shield = player ? b.playerShield : b.shield
  const lost = player ? effect?.lost : effect?.damage
  const guarded = player ? effect?.shield : undefined
  const kind = effect?.kind
  const classes = [
    'actor', player ? 'player' : 'foe',
    lost != null ? 'struck' : '', guarded && 'guarding',
    !player && kind === 'enemy' && 'enemy-turn',
    player && (kind === 'attack' || kind === 'magic' || kind === 'guard') && kind,
    !player && b.fury && 'enraged', !hp && 'defeated',
  ].filter(Boolean).join(' ')
  return <button className={classes} aria-label={`查看${name}状态`} onClick={() => inspect(player ? 'player' : 'enemy')}>
    <span key={effect?.serial || 'idle'} className="sprite-box">
      <img src={art('spirits/' + (player ? 'fox' : b.id))} className="spirit" alt={name} />
      {player && <>
        <img alt="" src={art('spirits/jump')} className="pose leap" />
        <img alt="" src={art('spirits/crouch')} className="pose crouch" />
        <img alt="" src={art('spirits/sit')} className="pose sit" />
        <img alt="" src={art('spirits/rise')} className="pose rise" />
      </>}
      {guarded ? <i className="ward" /> : null}
      {lost != null && <i className="impact" />}
    </span>
    <span className="health">
      <strong>{name}</strong>
      <span className="hp">
        <span className="track"><span className="hp-fill" style={{width: `${100 * hp / maxHp}%`}} /></span>
        <span className="hp-number">{hp} / {maxHp}</span>
        {shield > 0 && <span className="shield"><Shield />{shield}</span>}
      </span>
    </span>
    <Status b={b} player={player} />
    {effect && <span key={'fx' + effect.serial} className="floating" aria-live="polite">
      {lost != null && <span className={lost ? 'lost' : 'blocked'}>{lost ? '−' + lost : '格挡'}</span>}
      {!!guarded && <span className="blocked"><Shield />+{guarded}</span>}
      {player && !!effect.heal && <span className="healed">+{effect.heal}</span>}
    </span>}
  </button>
}

function Intent({ run, inspect }: { run: Run; inspect: Inspect }) {
  const move = intent(run)
  const claw = <svg viewBox="0 0 40 32" fill="currentColor" aria-hidden="true">
    <path d="M0 26 7 13l3-1 1-2L25 0 11 16l-1 3-2 .5zm6 6 6-12 3-1 3-5L36 0 21 18l-.7 3-3 .6L10 30Zm14-1 4-8 2-1 3-5 11-9-7 11-1 4-3 .5z" />
  </svg>
  return <button className="intent" onClick={() => inspect('enemy')} aria-label={`${move.name} ${move.amount}，${move.text}`}>
    {move.total ? claw : move.heal ? <HeartPulse /> : move.shield ? <Shield /> : <ChevronsUp />}
    {move.name} {move.amount}
    {move.shield && move.power ? <small>力 +{move.power}</small> : null}
    <span className="move-details">{move.text}</span>
  </button>
}

interface Props {
  run: Run
  dispatch: Dispatch
  effect?: Effect
  inspect: Inspect
  blocked: boolean
}

export function Battle({ run, dispatch, effect, inspect, blocked }: Props) {
  const b = run.battle!
  const playable = b.hand.some(card => cardInfo(card).cost <= b.energy)
  const end = () => dispatch({ type: 'end' })
  const ready = b.moon === 4
  return <div className={`arena${ready ? ' moon-ready' : ''}`}>
    <Scenery chapter={run.chapter} />
    <Actor run={run} player inspect={inspect} effect={effect} />
    <Actor run={run} player={false} inspect={inspect} effect={effect} />
    <Intent run={run} inspect={inspect} />
    {effect?.echo && <span key={effect.serial} className="echo-burst">月映</span>}
    <button className="moon-gauge" onClick={() => inspect('moon')} aria-label={`月映 ${b.moon}/5，查看效果`}>
      <span>月映 {b.moon}/5</span>
      <span className="phases" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(i => <i key={i} className={i < b.moon ? 'lit' : ''} style={vars({ '--phase': i })} />)}
      </span>
    </button>
    <Hand key={b.turn} run={run} blocked={blocked} play={uid => dispatch({ type: 'play', uid })} end={end} />
    <div className="battle-bottom">
      <button className="pile draw" aria-label={`抽牌堆 ${b.draw.length} 张`} onClick={() => inspect('draw')}>
        <img src={art('draw')} alt="" /><span>{b.draw.length}</span>
      </button>
      <button className="energy" onClick={() => inspect('moon')} aria-label={`灯火 ${b.energy} / 3`}>
        <img alt="" src={art('lantern')} />
        <span>{b.energy}/3</span>
      </button>
      <BrushButton className={`end-turn${!playable ? ' waiting' : ''}`} onClick={end} aria-keyshortcuts="Space">
        结束回合
      </BrushButton>
      <button className="pile discard" aria-label={`弃牌堆 ${b.discard.length} 张`} onClick={() => inspect('discard')}>
        <img src={art('discard')} alt="" /><span>{b.discard.length}</span>
      </button>
    </div>
  </div>
}
