import { useEffect, useRef, useState } from 'react'
import { sound } from './audio'
import { prepareArt } from './art'
import type { Preferences } from './audio'
import { makeRoute } from './game/route'
import { newSeed } from './game/random'
import { act, newRun } from './game/run'
import { progress, readSave, storeSave } from './game/save'
import type { Save } from './game/save'
import type { Action, Run } from './game/types'
import { Title } from './components/Title'
import { CardWindow } from './components/Cards'
import { Help, SettingsPanel } from './components/Options'
import { Battle } from './components/Battle'
import type { Effect } from './components/Battle'
import { Hud, Info } from './components/Hud'
import type { InfoView } from './components/Hud'
import { Book, NewVoyage } from './components/Book'
import type { Setup } from './components/Book'
import { RouteMap, MapDialog } from './components/RouteMap'
import { Ending, EventStop, Rest, Reward, Shop } from './components/Stops'
import './styles/battle-responsive.css'

type Panel = 'settings' | 'new' | 'help' | 'book' | InfoView
const ended = (r?: Run) => r?.phase === 'loss' || r?.phase === 'win'

function App() {
  const [save, setSave] = useState(readSave)
  const { prefs } = save
  const [run, setRun] = useState<Run>()
  const [panel, setPanel] = useState<Panel>()
  const [setup, setSetup] = useState<Setup>()
  const [notice, setNotice] = useState('')
  const [effect, setEffect] = useState<Effect>()
  const [transition, setTransition] = useState(false)
  const messageTimer = useRef<number>(0)
  const fxTimer = useRef<number>(0)
  const serial = useRef(0)
  const lock = useRef(0)
  const phase = run?.phase
  const boss = run?.battle?.id === 'stag' || run?.battle?.id === 'phoenix' || run?.battle?.id === 'dragon'

  useEffect(() => {
    sound.configure(prefs, phase === 'battle' ? (boss ? 2 : 1) : 0)
  }, [prefs, phase, boss])

  useEffect(() => prepareArt(run, save.run), [run, save.run])

  function toast(value: string) {
    window.clearTimeout(messageTimer.current)
    setNotice(value)
    messageTimer.current = window.setTimeout(() => setNotice(''), 1800)
  }

  function saveProgress(next: Save) {
    setSave(next)
    if (!storeSave(next)) toast('浏览器未允许保存，关闭页面将丢失进度')
  }

  function change(value: Preferences) {
    saveProgress({ ...save, prefs: value })
    sound.configure(value, phase === 'battle' ? (boss ? 2 : 1) : 0)
    if (!value.muted) sound.unlock()
  }

  function openJourney(r: Run) {
    setRun(r)
    setPanel(undefined)
    setNotice('')
    setEffect(undefined)
    lock.current = 0
    sound.play('sail')
  }

  function start(custom?: Setup) {
    let seed = custom?.seed || newSeed()
    // A fresh browser sees the combo encounter. Its voyage code replays exactly,
    // even on a different browser. Later games can start against any local spirit.
    if (!custom && !save.journal.cards.length) {
      const base = seed
      for (let i = 0; i < 40 && makeRoute(seed, 0)[0][0].spirit !== 'wolf'; i++) seed = base + i
    }
    const next = newRun(seed, custom?.difficulty ?? 0)
    openJourney(next)
    saveProgress(progress(save, next))
  }

  function dispatch(action: Action) {
    if (!run || panel || transition || performance.now() < lock.current) return
    const next = structuredClone(run)
    const result = act(next, action)
    if (result.error) {
      sound.play('no')
      toast(result.error)
      return
    }
    const inBattle = run.phase === 'battle'
    const leaving = inBattle && next.phase !== 'battle'
    const duration = prefs.motion && !prefs.quick ? 1 : .28
    lock.current = performance.now() + (action.type === 'end' ? 435 : inBattle ? 128 : 120) * duration
    window.clearTimeout(fxTimer.current)
    setEffect({ ...result, serial: ++serial.current })
    if (result.text) toast(result.text)
    else setNotice('')
    if (inBattle) {
      sound.play(result.echo ? 'echo' : result.kind === 'enemy' ? 'enemy' : result.kind === 'attack' ? 'hit' : 'guard')
    } else sound.play(result.kind === 'buy' || action.type === 'claim' ? 'coin' : next.phase === 'battle' ? 'deal' : 'tap')

    // Commit once, before the transition. Reloading can never grant loot twice.
    saveProgress(progress(save, next))
    if (leaving) {
      setTransition(true)
      setRun({ ...next, phase: 'battle' })
      fxTimer.current = window.setTimeout(() => {
        setEffect(undefined)
        setRun(next)
        setTransition(false)
        sound.play(next.phase === 'loss' ? 'lost' : 'win')
      }, 810 * duration)
    } else {
      setRun(next)
      fxTimer.current = window.setTimeout(() => setEffect(undefined), prefs.quick ? 425 : 870)
    }
  }

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || panel || transition || e.repeat || e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      if (run && !ended(run)) setPanel('settings')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel, transition, run])

  const close = () => setPanel(undefined)
  const home = () => { setRun(undefined); setEffect(undefined); setNotice(''); close() }
  const inspect = (view: InfoView) => { if (!transition) setPanel(view) }
  const options = {
    onHelp: () => setPanel('help'),
    onBook: () => setPanel('book'),
    onNew: () => { setSetup(undefined); setPanel('new') },
  }
  const controls = {
    muted: prefs.muted,
    onSettings: () => { if (!transition) setPanel('settings') },
    onMute: () => { change({ ...prefs, muted: !prefs.muted }); if (prefs.muted) sound.play('tap') },
  }

  function view() {
    if (!run) return <Title {...controls} {...options} saved={!!save.run}
      onPlay={() => save.run ? openJourney(save.run) : start()} />
    if (ended(run)) return <Ending run={run} onNew={options.onNew} onHome={home} onRetry={() => start(run)} />
    const props = { run, dispatch }
    return <main className="screen voyage">
      <Hud run={run} {...controls} inspect={inspect} />
      {run.phase === 'battle' && <Battle {...props} inspect={inspect} effect={effect} blocked={!!panel || transition} />}
      {run.phase === 'map' && <RouteMap run={run} travel={row => dispatch({ type: 'travel', row })} />}
      {run.phase === 'reward' && <Reward {...props} />}
      {run.phase === 'shop' && <Shop {...props} />}
      {run.phase === 'event' && <EventStop {...props} />}
      {run.phase === 'rest' && <Rest {...props} />}
    </main>
  }

  function overlay() {
    if (!panel) return null
    switch (panel) {
      case 'new': return <NewVoyage initial={setup} active={!!save.run} onStart={start} onClose={close} />
      case 'book': return <Book journal={save.journal} onClose={close} onReplay={(seed, difficulty) => {
        setSetup({ seed, difficulty }); setPanel('new')
      }} />
      case 'settings': return <SettingsPanel {...options} prefs={prefs} seed={run?.seed} onClose={close}
        onChange={change} onHome={run ? home : undefined} />
      case 'help': return <Help onClose={close} />
      case 'map': return run && <MapDialog run={run} onClose={close} />
      default: return run && <Info key={panel} view={panel} run={run} onClose={close} inspect={inspect} />
    }
  }

  return <div className={`app${prefs.motion ? '' : ' still'}`}
    onPointerDownCapture={() => sound.unlock()} onKeyDownCapture={() => sound.unlock()}>
    <CardWindow />
    {view()}
    {overlay()}
    {notice && <div className="toast" role="status" key={notice}>{notice}</div>}
  </div>
}

export default App
