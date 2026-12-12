import { useEffect, useRef } from 'react'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { Settings, Volume2, VolumeX, X } from 'lucide-react'
import { sound } from '../audio'

export const art = (id: string) => `./art/${id}.webp`
export const vars = (values: Record<string, number | string>) => values as CSSProperties

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

export function IconButton({ label, className = '', ...props }: ButtonProps & { label: string }) {
  return <button type="button" className={`icon-button ${className}`} title={label} aria-label={label} {...props} />
}

export function BrushButton({ className = '', children, ...props }: ButtonProps) {
  return <button type="button" className={`brush-button ${className}`} {...props}>
    <img alt="" src={art('red')} draggable={false} />
    <span>{children}</span>
  </button>
}

export interface ControlsProps {
  muted: boolean
  onMute: () => void
  onSettings: () => void
}

export function Controls({ muted, onMute, onSettings }: ControlsProps) {
  return <div className="controls">
    <IconButton label={muted ? '开启声音' : '关闭声音'} onClick={onMute} className="round-button">
      {muted ? <VolumeX /> : <Volume2 />}
    </IconButton>
    <IconButton label="设置" onClick={onSettings} className="round-button gear"><Settings /></IconButton>
  </div>
}

export function Heading({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h2 className={`heading ${className}`}>{children}</h2>
}

export function Modal({ title, children, onClose, className = '' }: {
  title: string; children: ReactNode; onClose: () => void; className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-label={title} className={`modal ${className}`}
    onCancel={e => { e.preventDefault(); onClose() }}
    onClick={e => {
      if (e.target !== ref.current) return
      const rect = ref.current!.getBoundingClientRect()
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) onClose()
    }}>
    <div className="modal-head">
      <Heading>{title}</Heading>
      <IconButton label="关闭" className="close" onClick={() => { sound.play('tap'); onClose() }}><X /></IconButton>
    </div>
    <div className="modal-body">{children}</div>
  </dialog>
}

export function Motes({ chapter = 0, title = false }: { chapter?: number; title?: boolean }) {
  return <div className={`motes season-${chapter}`} aria-hidden="true">
    {Array.from({ length: chapter === 1 ? 45 : 28 }, (_, i) => <i key={i} style={vars({
      '--x': (i * 107 + 11) % 99,
      '--y': ((i * 227) % 71) + (title ? 17 : 4),
      '--size': 1.3 + i * 2 % 3,
      '--speed': `${4 + (i * 13 % 23) / 4}s`,
      '--delay': `-${(i * 22 % 49) / 4}s`,
    })} />)}
    {chapter === 0 && [4, 15, 27, 48, 64, 78, 89, 103, 121].map((x, i) =>
      <img key={x} src={art('leaf')} alt="" style={vars({
        '--x': x, '--size': 1.25 + i * 4 % 7 / 4,
        '--speed': `${13 + i * 7 % 10}s`, '--delay': `-${i * 4.82 + 1.6}s`,
      })} />)}
  </div>
}
