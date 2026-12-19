import { useEffect, type ReactNode } from 'react'
import { usePlayer } from '../../engines/execution/player'
import { usePlayback } from '../../engines/execution/usePlayback'

const SPEEDS = [0.25, 0.5, 1, 2, 4]

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d={d} />
  </svg>
)

function Btn({ onClick, label, children, primary, disabled }: { onClick: () => void; label: string; children: ReactNode; primary?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`h-10 min-w-10 px-3 rounded-md border text-sm font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        primary
          ? 'bg-accent-cyan text-brand-on border-accent-cyan hover:bg-accent-cyan/90 px-4'
          : 'bg-lab-800 border-line text-zinc-200 hover:bg-lab-700'
      }`}
    >
      {children}
    </button>
  )
}

export function Controls() {
  usePlayback()
  const { index, total, playing, speed } = usePlayer()
  const p = usePlayer.getState

  // Keyboard: space = play/pause, arrows = step, R = reset.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key === ' ') {
        e.preventDefault()
        p().toggle()
      } else if (e.key === 'ArrowRight') {
        p().pause()
        p().next()
      } else if (e.key === 'ArrowLeft') p().prev()
      else if (e.key.toLowerCase() === 'r') p().reset()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [p])

  const atStart = index === 0
  const atEnd = index >= total - 1

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <Btn label="Reset (R)" onClick={() => p().reset()} disabled={atStart && !playing}>
          <Icon d="M12 5V2L7 6.5 12 11V8a5 5 0 1 1-5 5H5a7 7 0 1 0 7-8z" />
        </Btn>
        <Btn label="Previous step (Left arrow)" onClick={() => p().prev()} disabled={atStart}>
          <Icon d="M6 6h2v12H6zM20 6v12L9.5 12z" />
        </Btn>
        <Btn label={playing ? 'Pause (Space)' : 'Play (Space)'} onClick={() => p().toggle()} primary>
          {playing ? <Icon d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <Icon d="M8 5v14l11-7z" />}
          <span>{playing ? 'Pause' : atEnd ? 'Replay' : 'Play'}</span>
        </Btn>
        <Btn
          label="Next step (Right arrow)"
          onClick={() => {
            p().pause()
            p().next()
          }}
          disabled={atEnd}
        >
          <Icon d="M16 6h2v12h-2zM4 6l10.5 6L4 18z" />
        </Btn>
        <span className="ml-auto font-mono text-xs text-zinc-400 tabular-nums">
          step {index + 1} / {total}
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={Math.max(total - 1, 0)}
        value={index}
        onChange={(e) => p().seek(Number(e.target.value))}
        className="w-full"
        aria-label="Timeline"
      />

      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mr-1">speed</span>
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => p().setSpeed(s)}
            aria-pressed={speed === s}
            className={`h-7 px-2.5 rounded border font-mono text-xs transition-colors ${
              speed === s ? 'bg-accent-cyan/15 border-accent-cyan text-brand' : 'bg-lab-800 border-line text-zinc-300 hover:bg-lab-700'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  )
}
