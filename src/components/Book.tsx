import { useState } from 'react'
import { Check, Dices } from 'lucide-react'
import { cardIds, relicIds, relics } from '../game/cards'
import { areas, difficulties, spiritIds, spirits } from '../game/spirits'
import type { Difficulty } from '../game/spirits'
import type { Journal } from '../game/save'
import { newSeed } from '../game/random'
import { art, BrushButton, IconButton, Modal } from './Common'
import { CardFace } from './Cards'
import '../styles/book.css'

interface BookProps {
  journal: Journal
  onClose: () => void
  onReplay: (seed: string, difficulty: Difficulty) => void
}

export function Book({ journal, onClose, onReplay }: BookProps) {
  const [tab, setTab] = useState(0)
  const [plus, setPlus] = useState(false)
  const totals = [cardIds.length, relicIds.length, spiritIds.length]
  const found = [journal.cards.length, journal.relics.length, journal.spirits.length]
  return <Modal className="book" title="行旅图鉴" onClose={onClose}>
    <div className="tabs">
      {['卡牌', '信物', '妖怪', '游记'].map((label, i) =>
        <button key={i} aria-pressed={tab === i} onClick={() => setTab(i)}>{label}</button>)}
    </div>
    {tab < 3 ? <p className="catalog-info">
      <span>{tab === 2 ? '已击败' : '已收集'} {found[tab]} / {totals[tab]}</span>
      {tab === 0 && <button className="link" role="switch" aria-checked={plus} onClick={() => setPlus(!plus)}>
        <span>{plus && <Check />}</span>强化效果
      </button>}
    </p> : <p className="catalog-info">已结算 {journal.attempts} 局　通关 {journal.wins} 次</p>}
    {tab === 0 && <div className="deck-grid">
      {cardIds.map(id => <div key={id} className="card-button">
        <CardFace card={{ id, plus }} />
        {journal.cards.includes(id) && <Check className="collected" aria-label="已收集" />}
      </div>)}
    </div>}
    {tab === 1 && <div className="relic-list">
      {relicIds.map(id => <div key={id}>
        <img src={art('relics/' + relics[id].art)} alt="" loading="lazy" />
        <div><h3>{relics[id].name}{journal.relics.includes(id) && <Check aria-label="已收集" />}</h3>
          <p>{relics[id].text}</p></div>
      </div>)}
    </div>}
    {tab === 2 && <div className="relic-list bestiary">
      {spiritIds.map((id, i) => <div key={id}>
        <img src={art('spirits/' + id)} alt="" loading="lazy" />
        <div><h3>{spirits[id].name}{journal.spirits.includes(id) && <Check aria-label="已击败" />}</h3>
          <small>{areas[Math.floor(i / 5)].name} · {i % 5 === 4 ? '守关' : i % 5 === 3 ? '精英' : '妖怪'}</small>
          <p>{spirits[id].tale}</p></div>
      </div>)}
    </div>}
    {tab === 3 && <div className="history">
      {journal.history.length === 0 && <div className="empty">
        <img alt="" src={art('spirits/sit')} /><p>每段旅程结束后，航程码和战绩会记在这里。</p>
      </div>}
      {journal.history.map((entry, i) => <div className="entry" key={i}>
        <div><h3>{entry.win ? '灯归彼岸' : areas[entry.chapter].name + ' · ' + spirits[entry.foe].name}</h3>
          <p>{difficulties[entry.difficulty].name}　{entry.cleared} / 24 渡　{entry.turns} 回合</p></div>
        <button className="link" onClick={() => onReplay(entry.seed, entry.difficulty)}>
          {entry.seed} · 重走
        </button>
      </div>)}
    </div>}
  </Modal>
}

export interface Setup { seed: string; difficulty: Difficulty }
export function NewVoyage({ initial, active, onStart, onClose }: {
  initial?: Setup; active: boolean; onStart: (setup: Setup) => void; onClose: () => void
}) {
  const [difficulty, setDifficulty] = useState<Difficulty>(initial?.difficulty ?? 0)
  const [seed, setSeed] = useState(initial?.seed ?? '')
  return <Modal className="new-voyage" title="自选开局" onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); onStart({ seed: seed.trim() || newSeed(), difficulty }) }}>
      <div className="tabs">
        {difficulties.map((level, i) => <button type="button" key={i} aria-pressed={i === difficulty}
          onClick={() => setDifficulty(i as Difficulty)}>{level.name}</button>)}
      </div>
      <p>{difficulties[difficulty].text}</p>
      <div className="seed-input">
        <label htmlFor="seed">航程码</label>
        <input id="seed" type="text" maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false}
          value={seed} onChange={e => setSeed(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          placeholder="留空随机生成" />
        <IconButton label="随机航程码" onClick={() => setSeed(newSeed())}><Dices /></IconButton>
      </div>
      <p>输入相同的字母或数字组合，即可重走同一条航线。</p>
      {active && <p className="warning">启程后将覆盖本机正在进行的旅程。</p>}
      <BrushButton type="submit">{active ? '确认重新启程' : '启程'}</BrushButton>
    </form>
  </Modal>
}
