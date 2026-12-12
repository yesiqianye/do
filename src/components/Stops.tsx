import { useState } from 'react'
import { Check, ChevronRight, Coins, Heart, Minus, ScrollText, Sparkles } from 'lucide-react'
import { art, BrushButton, Heading, Modal } from './Common'
import { CardFace, DeckGrid } from './Cards'
import { Scenery } from './Battle'
import type { Dispatch } from './Battle'
import { cardInfo, cardName, cardPrice, relics } from '../game/cards'
import type { Card } from '../game/cards'
import { describeChoice, issue, RELIC_PRICE, REMOVE_PRICE, removable, restAmount, teaBonus } from '../game/run'
import { stories } from '../game/events'
import { currentStop } from '../game/route'
import { areas, difficulties, spirits } from '../game/spirits'
import type { Run } from '../game/types'
import '../styles/stops.css'

interface StopProps { run: Run; dispatch: Dispatch }

export function Reward({ run, dispatch }: StopProps) {
  const r = run.reward!
  const [selected, select] = useState<Card>()
  const boss = currentStop(run).type === 'boss'
  const relic = r.relic && relics[r.relic]
  return <section className="reward encounter">
    <Scenery chapter={run.chapter} />
    <div className="shade" />
    <div className="reward-inner">
      <Heading>{boss ? areas[run.chapter].name + ' · 已渡' : '战斗胜利'}</Heading>
      <div className="loot">
        <span><img src={art('relics/1')} alt="铜钱" />+{r.coins}</span>
        {r.healed > 0 && <span><Heart fill="currentColor" />+{r.healed}</span>}
        {relic && <span><img src={art('relics/' + relic.art)} alt="" />{relic.name}</span>}
      </div>
      {relic && <p className="reward-tale">{relic.text}</p>}
      <p className="invitation">选择一张牌加入牌组</p>
      <div className="choices">
        {r.choices.map(c => <button key={c.uid} className="pick-card"
          onClick={() => select(c)} aria-pressed={c.uid === selected?.uid}>
          <span className="card-button"><CardFace card={c} /></span>
          <span className={`rarity rarity-${cardInfo(c).rarity}`}>{cardInfo(c).rarity} · {cardInfo(c).style}</span>
        </button>)}
      </div>
      <div className="choice-text">{selected && <>{cardName(selected)}　{cardInfo(selected).text}</>}</div>
      <div className="choice-actions">
        <button className="link" onClick={() => dispatch({ type: 'claim' })}>跳过 <span>+{r.skipped}</span><img src={art('relics/1')} alt="铜钱" /></button>
        <BrushButton disabled={!selected} onClick={() => selected && dispatch({ type: 'claim', uid: selected.uid })}>
          {boss ? '渡往' + areas[run.chapter + 1].name : '收下'}
        </BrushButton>
      </div>
    </div>
  </section>
}

function EditDeck({ run, dispatch, onClose, mode }: StopProps & { onClose: () => void; mode: 'upgrade' | 'remove' }) {
  const [chosen, select] = useState<Card>()
  const upgrade = mode === 'upgrade'
  return <Modal className="deck-window edit-deck" title={upgrade ? '强化卡牌' : '移除卡牌'} onClose={onClose}>
    {chosen ? <div className="upgrading">
      <div className="upgrade-preview">
        <div className="card-button"><CardFace card={chosen} /></div>
        {upgrade && <><ChevronRight /><div className="card-button"><CardFace card={{ ...chosen, plus: true }} /></div></>}
      </div>
      <div className="choice-actions">
        <button className="link" onClick={() => select(undefined)}>重新挑选</button>
        <BrushButton onClick={() => { onClose(); dispatch({ type: mode, uid: chosen.uid }) }}>
          {upgrade ? '确认强化' : '移除 · ' + REMOVE_PRICE}
        </BrushButton>
      </div>
    </div> : <>
      <p className="note">{upgrade ? '选择一张牌查看强化后的效果。每张牌只能强化一次。' : '选择一张要移除的牌。本次商店仅限一次。'}</p>
      <DeckGrid deck={run.deck} choose={select} enabled={card => upgrade ? !card.plus : removable(run, card)} />
    </>}
  </Modal>
}

export function Rest({ run, dispatch }: StopProps) {
  const [upgrading, setUpgrading] = useState(false)
  const canUpgrade = run.deck.some(c => !c.plus)
  const heal = Math.min(run.maxHp - run.hp, restAmount(run))
  return <section className="encounter vignette">
    <img className="scene" src={art(areas[run.chapter].rest)} alt="小白在篝火旁歇脚" />
    <div className="vignette-copy">
      <Heading>歇脚</Heading>
      <p>{[
        '火上煮着茶，河边只听得见枯枝爆裂的轻响。再过一会儿，船就要开了。',
        '檐角落下的雪，在炭火旁化成一小滩水。寺里的晚钟敲过几声，爪子总算暖和了。',
        '浪花在洞口碎成白沫。小白把茶壶往火边推了推，听着潮声，等风小一些。',
      ][run.chapter]}</p>
      <div className="decisions">
        <button disabled={!heal && canUpgrade} onClick={() => dispatch({ type: 'rest' })}>
          <Heart /><span><b>小憩片刻</b><small>{heal ? `回复 ${heal} 点生命` : '生命已满'}</small></span><ChevronRight />
        </button>
        <button disabled={!canUpgrade} onClick={() => setUpgrading(true)}>
          <Sparkles /><span><b>灯下研习</b><small>强化一张牌{teaBonus(run) ? '，并回复 9 点生命' : ''}</small></span><ChevronRight />
        </button>
      </div>
    </div>
    {upgrading && <EditDeck run={run} dispatch={dispatch} mode="upgrade" onClose={() => setUpgrading(false)} />}
  </section>
}

export function EventStop({ run, dispatch }: StopProps) {
  const story = stories[run.seenEvents.at(-1)!]
  const [choice, select] = useState<number>()
  const valid = choice != null && !issue(run, story.choices[choice])
  const preview = valid ? describeChoice(run, story.choices[choice]) : undefined
  return <section className="encounter vignette story">
    <img className="scene" src={art(story.scene)} alt="" />
    <div className="vignette-copy">
      <Heading>{story.title}</Heading>
      <p>{story.intro}</p>
      <div className="decisions">
        {story.choices.map((opt, index) => {
          const reason = issue(run, opt)
          return <button key={opt.label} disabled={!!reason} aria-pressed={choice === index}
            aria-controls="event-explanation" onClick={() => select(choice === index ? undefined : index)}>
            <span><b>{opt.label}</b><small>{opt.detail}{reason && ' · ' + reason}</small></span>
            {choice === index ? <Check aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
          </button>
        })}
      </div>
      <div id="event-explanation" className="event-explanation" role="status" aria-live="polite" aria-atomic="true">
        {preview ? <>
          <strong>{preview.name}</strong>
          <span>{preview.effect}</span>
          {preview.changes.length > 0 && <small>{preview.changes.join('　')}</small>}
        </> : <span className="explain-hint"><ScrollText aria-hidden="true" />选一项查看影响，确定前可改选</span>}
      </div>
      <BrushButton disabled={!valid} onClick={() => {
        if (valid) dispatch({ type: 'event', index: choice })
      }}>确定</BrushButton>
    </div>
  </section>
}

export function Shop({ run, dispatch }: StopProps) {
  const shop = run.shop!
  const [removing, setRemoving] = useState(false)
  const [selected, select] = useState<Card | 'relic'>()
  const relic = shop.relic && relics[shop.relic]
  const cost = selected === 'relic' ? RELIC_PRICE : selected ? cardPrice(selected) : 0
  return <section className="encounter market">
    <img src={art('shop')} alt="" className="scene" />
    <div className="market-copy">
      <Heading>狸掌柜的夜市</Heading>
      <div className="stock">
        {shop.cards.map(c => <button key={c.uid} className="pick-card" onClick={() => select(c)}>
          <span className="card-button"><CardFace card={c} /></span>
          <span className={cardPrice(c) > run.coins ? 'poor' : ''}><img src={art('relics/1')} alt="铜钱" />{cardPrice(c)}</span>
        </button>)}
        {!shop.cards.length && <p>今晚的牌已售罄。</p>}
      </div>
      <div className="decisions">
        {relic && <button onClick={() => select('relic')}>
          <img src={art('relics/' + relic.art)} alt="" />
          <span><b>{relic.name} · 信物</b><small>{relic.text}</small></span>
          <span className={RELIC_PRICE > run.coins ? 'poor' : ''}><Coins />{RELIC_PRICE}</span>
        </button>}
        <button disabled={shop.removed || run.coins < REMOVE_PRICE || !run.deck.some(c => removable(run, c))}
          onClick={() => setRemoving(true)}>
          <Minus /><span>{shop.removed ? '已移除一张牌' : '移除一张牌'}</span>
          <span><Coins />{REMOVE_PRICE}</span>
        </button>
      </div>
      <BrushButton onClick={() => dispatch({ type: 'leave' })}>离开夜市</BrushButton>
    </div>
    {removing && <EditDeck run={run} dispatch={dispatch} mode="remove" onClose={() => setRemoving(false)} />}
    {selected && <Modal title={selected === 'relic' ? '购买信物' : '购买卡牌'} className="purchase" onClose={() => select(undefined)}>
      {selected === 'relic' && relic ? <>
        <img className="shop-relic" src={art('relics/' + relic.art)} alt="" /><h3>{relic.name}</h3><p>{relic.text}</p>
      </> : selected !== 'relic' && <div className="card-button"><CardFace card={selected} /></div>}
      <p className="budget">持有 {run.coins} 枚铜钱</p>
      <BrushButton disabled={cost > run.coins} onClick={() => {
        dispatch(selected === 'relic' ? { type: 'relic' } : { type: 'buy', uid: selected.uid })
        select(undefined)
      }}>{cost > run.coins ? '铜钱不足' : `买下 · ${cost}`}</BrushButton>
    </Modal>}
  </section>
}

interface EndProps { run: Run; onNew: () => void; onHome: () => void; onRetry: () => void }
export function Ending({ run, onNew, onHome, onRetry }: EndProps) {
  const win = run.phase === 'win'
  return <section className={`ending encounter ${win ? 'win' : 'loss'}`}>
    <img className="scene" src={art(win ? 'dawn-bg' : 'title-bg')} alt="" />
    <div className="ending-copy">
      <Heading>{win ? '灯归彼岸' : '灯火暂熄'}</Heading>
      <p>{win ? '晨光里，万盏河灯一一回到窗前。小白打了个哈欠，枕着尾巴睡着了。' :
        `在${areas[run.chapter].name}的第 ${run.path.length} 渡，${spirits[run.battle!.id].name}拦下了小白。水面还映着来时的月亮。`}</p>
      <dl>{[
        ['渡口', run.stats.cleared + ' / 24'], ['战胜妖怪', run.stats.battles],
        ['出牌', run.stats.played], ['月映', run.stats.echoes],
      ].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <p className="seed-line">{difficulties[run.difficulty].name}　航程码 <strong>{run.seed}</strong></p>
      <BrushButton onClick={onNew}>再渡一夜</BrushButton>
      <div className="info-links">
        <button className="link" onClick={onRetry}>重走此航程</button>
        <button className="link" onClick={onHome}>回到主菜单</button>
      </div>
    </div>
  </section>
}
