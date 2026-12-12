import { GalleryHorizontalEnd, Heart, Layers, Map, ScrollText } from 'lucide-react'
import { relics } from '../game/cards'
import { areas, difficulties, spirits } from '../game/spirits'
import { intent } from '../game/combat'
import { art, Controls, IconButton, Modal } from './Common'
import type { Run } from '../game/types'
import type { ControlsProps } from './Common'
import { DeckGrid } from './Cards'
import '../styles/hud.css'

export type InfoView = 'deck' | 'draw' | 'discard' | 'player' | 'enemy' | 'log' | 'moon' | 'relics' | 'map'
export type Inspect = (view: InfoView) => void

interface HudProps extends ControlsProps {
  run: Run
  inspect: Inspect
}

export function Hud({ run, inspect, ...controls }: HudProps) {
  const subtitle = run.phase === 'battle' ? `第 ${run.battle!.turn} 回合`
    : <>第 {run.path.length + Number(run.phase === 'map')} 渡<span className="chapter-total"> / 共 8 渡</span></>
  const onMap = run.phase === 'map'
  return <header className="hud">
    <div className="resources">
      <button className="vitals" onClick={() => inspect('player')} aria-label={`生命 ${run.hp} / ${run.maxHp}，查看状态`}>
        <Heart aria-hidden="true" />{run.hp}<span> / </span>{run.maxHp}
      </button>
      <i className="divider" />
      <span className="cash" aria-label={`铜钱 ${run.coins}`} title="铜钱"><img src={art('relics/1')} alt="" />{run.coins}</span>
      <i className="divider" />
      <button className="relics" title="查看信物" aria-label="查看信物" onClick={() => inspect('relics')}>
        {run.relics.slice(0, 3).map(id => <img key={id} src={art('relics/' + relics[id].art)} alt={relics[id].name} />)}
        {run.relics.length > 1 && <span>{run.relics.length}</span>}
      </button>
    </div>
    <div className="chapter">
      <strong>{areas[run.chapter].title}</strong>
      <span>{subtitle}</span>
    </div>
    <nav aria-label="行旅菜单" className="tools">
      <i className="divider" />
      <IconButton label="查看牌组" onClick={() => inspect('deck')}><GalleryHorizontalEnd /></IconButton>
      <IconButton label={onMap ? '查看行程' : '查看地图'} onClick={() => inspect(onMap ? 'player' : 'map')}>
        {onMap ? <ScrollText /> : <Map />}
      </IconButton>
      <i className="divider" />
      <Controls {...controls} />
    </nav>
  </header>
}

export const infoTitles = {
  deck: '我的牌组', draw: '抽牌堆', discard: '弃牌堆', player: '行旅状态',
  enemy: '妖怪意图', log: '战斗记录', moon: '月映与灯火', relics: '随身信物', map: '行旅地图',
}

interface InfoProps { run: Run; view: Exclude<InfoView, 'map'>; onClose: () => void; inspect: Inspect }
export function Info({ run, view, onClose, inspect }: InfoProps) {
  const b = run.battle
  const deck = view === 'deck' ? run.deck : view === 'draw' ? b?.draw : view === 'discard' ? b?.discard : undefined
  const foe = b && spirits[b.id]
  const player = view === 'player'
  const piles = <Layers />
  return <Modal title={infoTitles[view] + (deck ? ' · ' + deck.length : '')} onClose={onClose} className={deck ? 'deck-window' : 'info-window'}>
    {deck && <>
      {view === 'draw' && <p className="note">按入手顺序展示。抽牌堆用尽时自动洗入弃牌堆。</p>}
      {view === 'deck' && <p className="note">{run.deck.filter(c => c.plus).length} 张已强化　·　{run.relics.length} 件信物</p>}
      {deck.length === 0 ? <p className="empty">此处暂无卡牌</p>
        : <DeckGrid deck={view === 'draw' ? [...deck].sort((a, b) => a.uid - b.uid) : deck} />}
      {view === 'discard' && b && b.faded.length > 0 && <>
        <p className="note faded">已消散 · 本场不再抽到</p><DeckGrid deck={b.faded} />
      </>}
    </>}
    {view === 'relics' && <div className="relic-list">{run.relics.map(id =>
      <div key={id}><img src={art('relics/' + relics[id].art)} alt="" /><div>
        <h3>{relics[id].name}{id === 'flask' && run.revived ? ' · 已使用' : ''}</h3><p>{relics[id].text}</p>
      </div></div>
    )}</div>}
    {view === 'moon' && <div className="prose">
      <img className="portrait" src={art('relics/5')} alt="" />
      <h3>再出 {5 - (b?.moon ?? 0)} 张牌，触发月映</h3>
      <p>每打出 5 张牌，第 5 张额外生效一次，不多耗灯火。进度跨回合保留。新战斗开始时重置。用低费牌调好顺序，把月映留给强力牌。</p>
      <p>牌角数字是所需灯火。每回合补满 3 点，剩余灯火不会保留。手牌最多 8 张。标有「消散」的牌每场只能打出一次。</p>
      <p>点击手牌选中，再点取消。向上拖过金线，松开出牌，拖回手中可取消。数字键 1–8 选牌，按 ↑ 打出，空格结束回合。</p>
    </div>}
    {(player || view === 'enemy') && <div className="prose">
      <img className="portrait" src={art('spirits/' + (player ? 'fox' : b!.id))} alt="" />
      <h3>{player ? '小白' : foe?.name}　{player ? run.hp : b?.hp} / {player ? run.maxHp : b?.maxHp}</h3>
      {player && <>
        <p>{difficulties[run.difficulty].name} · 第 {Math.min(run.stats.cleared + 1, 24)} 渡 / 24　已胜 {run.stats.battles} 场　月映 {run.stats.echoes} 次</p>
        <p className="seed-line">航程码 <strong>{run.seed}</strong></p>
        {b && <>
          <p>护盾 {b.playerShield}　力量 {b.playerPower}　灯火 {b.energy}</p>
          {b.playerWeak > 0 && <p>虚弱 {b.playerWeak} 回合，攻击伤害降低 25%。</p>}
          {b.playerFrail > 0 && <p>脆弱 {b.playerFrail} 回合，从卡牌获得的即时护盾减少 25%。</p>}
          {b.reflect > 0 && <p>松针　受到攻击时反伤 {b.reflect} 点，无视护盾。</p>}
          {b.armor > 0 && <p>琥珀　每回合自动获得 {b.armor} 点护盾。</p>}
          {(b.nextEnergy > 0 || b.nextShield > 0) && <p>下回合额外获得 {b.nextShield} 点护盾、{b.nextEnergy} 点灯火。</p>}
        </>}
      </>}
      {!player && b && foe && <>
        <p><strong>{intent(run).name}　</strong>{intent(run).text}</p>
        <p>护盾 {b.shield}　力量 {b.power}{foe.fury ? (b.fury ? '　已异变' : '　半血后下回合异变') : ''}</p>
        {b.burn > 0 && <p>灼烧　行动前失去 {b.burn} 点生命，随后减少 2 层。</p>}
        {b.weak > 0 && <p>虚弱 {b.weak} 回合，攻击伤害降低 25%。</p>}
        {b.vulnerable > 0 && <p>易伤 {b.vulnerable} 回合，受到的攻击伤害增加 50%。</p>}
        <p className="tale">{foe.tale}</p>
      </>}
      <div className="info-links">
        <button className="link" onClick={() => inspect('deck')}>{piles}查看牌组</button>
        {b && <button className="link" onClick={() => inspect('log')}><ScrollText />战斗记录</button>}
      </div>
    </div>}
    {view === 'log' && <div className="prose">{b?.log.length ? b.log.map((entry, i) => <p key={i}>{entry}</p>) : <p>战斗刚刚开始。</p>}</div>}
  </Modal>
}
