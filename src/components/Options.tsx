import { useState } from 'react'
import { BookOpen, Check, CircleHelp, Dices, Home, Maximize, Minimize, Music2, Sparkles, Volume2, Zap } from 'lucide-react'
import { art, BrushButton, Modal } from './Common'
import { sound } from '../audio'
import type { Preferences } from '../audio'
import '../styles/overlay.css'

interface SettingsProps {
  prefs: Preferences
  onChange: (value: Preferences) => void
  onClose: () => void
  onHome?: () => void
  onNew: () => void
  onHelp: () => void
  onBook: () => void
  seed?: string
}
export function SettingsPanel({ prefs, onChange, onClose, onHome, onNew, onBook, onHelp, seed }: SettingsProps) {
  const [fullError, setFullError] = useState(false)
  function update(key: keyof Preferences, value: number | boolean) {
    onChange({ ...prefs, [key]: value, ...(['music', 'effects'].includes(key) ? { muted: false } : {}) })
  }
  return <Modal title="设置" onClose={onClose} className="settings">
    <div className="settings-content">
      {(['music', 'effects'] as const).map(key => <label className="setting-row" key={key}>
        {key === 'music' ? <Music2 /> : <Volume2 />}
        <span>{key === 'music' ? '音乐' : '音效'}</span>
        <input type="range" min="0" max="100" value={prefs[key]}
          onChange={e => update(key, Number(e.target.value))} onPointerUp={() => sound.play('tap')} />
        <output>{prefs[key]}</output>
      </label>)}
      {(['motion', 'quick'] as const).map(key =>
        <button key={key} className="setting-row" role="switch" aria-checked={prefs[key]} onClick={() => update(key, !prefs[key])}>
          {key === 'motion' ? <Sparkles /> : <Zap />}
          {key === 'motion' ? '动态画面' : '快速战斗'}
          <span className="check">{prefs[key] && <Check />}</span>
        </button>)}
      {document.fullscreenEnabled && <button className="setting-row" onClick={async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen()
          else await document.documentElement.requestFullscreen()
          onClose()
        } catch { setFullError(true) }
      }}>
        {document.fullscreenElement ? <Minimize /> : <Maximize />}
        {fullError ? '当前窗口不支持全屏' : document.fullscreenElement ? '退出全屏' : '全屏显示'}
      </button>}
      <div className="setting-links">
        <button className="link" onClick={onBook}><BookOpen />图鉴</button>
        <button className="link" onClick={onHelp}><CircleHelp />玩法</button>
        <button className="link" onClick={onNew}><Dices />自选开局</button>
      </div>
      {seed && <p className="seed-line">航程码 <strong>{seed}</strong></p>}
      <BrushButton onClick={onClose}>{onHome ? '继续旅程' : '返回'}</BrushButton>
      {onHome && <button className="link" onClick={onHome}><Home />保存并回到主菜单</button>}
    </div>
  </Modal>
}

const lessons = [
  { name: '启程', art: 'spirits/fox', title: '带一盏灯，过三重水', body: [
    ['目的', '替迷路的灯火寻找归处。穿过枫津、雪寺和溟海，在每章第 8 渡击败守关者。生命耗尽，旅程结束。'],
    ['出牌', '每回合抽 5 张牌，补满 3 点灯火。牌角是消耗。点击选牌，再点取消。向上拖过金线，松开出牌，拖回可取消。'],
    ['回合', '看妖怪头顶的意图。用护盾抵挡它的攻击，再按「结束回合」。余牌进入弃牌堆，下回合护盾清空。抽牌堆用完会自动洗牌。'],
  ] },
  { name: '月映', art: 'relics/5', title: '把好牌留给第五次', body: [
    ['月映', '每打出 5 张牌，第 5 张会免费再生效一次。计数跨回合保留，战斗结束后清零。重复生效不多占次数。'],
    ['配合', '例如月映为 3/5 时，先用「狐火」，再出「逐月」。逐月获得狐火加成，还会触发月映，单张就能打出 36 点伤害。'],
    ['看准时机', '鼠标移到牌上或轻点查看效果。利用低消耗牌调节月映，留意敌人是否在蓄力，必要时让月映复制防守牌。'],
  ] },
  { name: '状态', art: 'relics/8', title: '知彼知己', body: [
    ['灼烧', '敌人行动前，按层数直接扣除生命，无视护盾。随后减少 2 层。'],
    ['易伤与虚弱', '易伤使目标受到的攻击伤害增加 50%。虚弱使攻击伤害降低 25%。层数代表剩余回合。'],
    ['力量与消散', '每点力量使每一段攻击伤害增加 1 点。标有「消散」的牌打出后暂时移出本场战斗。点击角色能查阅当前状态。'],
  ] },
  { name: '航路', art: 'tokens/rest', title: '每一站都算数', body: [
    ['选路', '沿亮起的航线前进。精英掉落信物，歇脚可回血或强化，商店能买牌、买信物和删牌。在奇遇中，先点选查看代价和收获，再点「确定」。'],
    ['收集', '获胜后从 3 张牌中挑 1 张，也可以放弃选牌。信物拾取后自动生效。点击顶部的信物、牌组或地图可以随时查阅。'],
    ['操作与存档', '数字键 1–8 选牌，↑ 打出，空格结束回合，Esc 取消选牌、返回或打开设置。进度自动保存。设置中可输入航程码重走航线。'],
  ] },
]

export function Help({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const page = lessons[index]
  return <Modal title="玩法说明" onClose={onClose} className="help">
    <div className="tabs">
      {lessons.map((l, i) => <button key={l.name} aria-pressed={index === i} onClick={() => setIndex(i)}>{l.name}</button>)}
    </div>
    <article key={index}>
      <img src={art(page.art)} alt="" />
      <h3>{page.title}</h3>
      {page.body.map(([name, content]) => <p key={name}><strong>{name}</strong>{content}</p>)}
      <BrushButton onClick={() => index < lessons.length - 1 ? setIndex(index + 1) : onClose()}>
        {index < lessons.length - 1 ? '下一页' : '明白了'}
      </BrushButton>
    </article>
  </Modal>
}
