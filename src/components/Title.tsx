import { art, BrushButton, Controls, Motes } from './Common'
import type { ControlsProps } from './Common'
import '../styles/title.css'

interface TitleProps extends ControlsProps {
  saved: boolean
  onPlay: () => void
  onNew: () => void
  onBook: () => void
  onHelp: () => void
}

export function Title({ saved, onPlay, onNew, onBook, onHelp, ...controls }: TitleProps) {
  return <main className={`title-screen screen ${saved ? 'with-save' : ''}`}>
    <picture className="title-scene">
      <source media="(min-aspect-ratio: 2/1)" srcSet={art('wide-bg')} />
      <source media="(orientation: portrait) and (min-aspect-ratio: 3/5)" srcSet={art('tablet-bg')} />
      <source media="(orientation: portrait)" srcSet={art('mobile-bg')} />
      <img src={art('title-bg')} alt="" fetchPriority="high" />
    </picture>
    <div className="lamp-shine" />
    <Motes title />
    <Controls {...controls} />
    <h1 className="title-mark">
      <img src={art('title-mark')} alt="渡夜" />
      <span lang="en">NIGHTFERRY</span>
    </h1>
    <nav className="title-menu" aria-label="主菜单">
      <BrushButton className="start" onClick={onPlay}>
        <i aria-hidden="true" />{saved ? '继续旅程' : '启程'}<i aria-hidden="true" />
      </BrushButton>
      <div className="minor-actions">
        {saved && <button onClick={onNew} className="new-game">重新启程</button>}
        <button onClick={onBook}><BookOpen />行旅图鉴</button>
        <button onClick={onHelp}><ScrollText />玩法说明</button>
      </div>
    </nav>
  </main>
}

function BookOpen() {
  return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
    <path d="M16 11C13 7 7 6 3.6 8v15C8 21.5 12.5 21 16 25c3.5-4 8-3.5 12.4-2V8C25 6 19 7 16 11v14Z" />
    <path d="m3.6 10-2.3 1.2L1 26c5.5-1.5 10.5-2 15 .8 4.5-2.8 9.5-2.3 15-.8l-.3-14.8-2.3-1.2" />
  </svg>
}

function ScrollText() {
  return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
    <path d="M9 8a2.6 2.6 0 1 1 0-5.2h15.7c3 0 3.8 5.3.4 5.3L9 8Zm14.2-.1c-1.5-1.5-.6-5 1.7-5M9 8 6 23m18-15-3.2 15.3" />
    <path d="M5.6 23.2c-2.9 0-3.3 5.9 0 5.9h17.3a3 3 0 0 1 0-5.9H5.6Zm17.3 0a2.95 2.95 0 0 1 0 5.9m.1-2.1c.9-.3.9-1.4.1-1.8" />
  </svg>
}
