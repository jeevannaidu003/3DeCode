import { useMemo } from 'react'
import { BASE_MS, usePlayer } from '../../engines/execution/player'
import { boardLayout, type BoardLayout } from '../../engines/visualization/layout'
import { useLab } from '../../store/lab'
import { Block, type BlockStatus } from './Block'
import { Indicators } from './Indicators'
import { Platform } from './Platform'
import { SceneCanvas, type Frame } from './SceneShell'

/** Maps the current trace step to a visual status for each slot. */
function statusFor(pos: number, op: string, focus: number[], sortedFrom: number): BlockStatus {
  if (pos >= sortedFrom) return 'sorted'
  if (!focus.includes(pos)) return 'idle'
  if (op === 'swap') return 'swap'
  if (op === 'no-swap') return 'nosw'
  if (op === 'compare') return 'compare'
  return 'idle'
}

function Blocks({ layout }: { layout: BoardLayout }) {
  const input = useLab((s) => s.input)
  const trace = useLab((s) => s.trace)
  const ids = useLab((s) => s.ids)
  const index = usePlayer((s) => s.index)
  const speed = usePlayer((s) => s.speed)

  const step = trace.steps[Math.min(index, trace.steps.length - 1)]
  const order = ids[Math.min(index, ids.length - 1)]
  const duration = Math.min(1.2, Math.max(0.16, ((BASE_MS / speed) / 1000) * 0.7))

  // Block id -> current slot
  const slotOf = useMemo(() => {
    const m = new Array<number>(order.length)
    order.forEach((id, pos) => (m[id] = pos))
    return m
  }, [order])

  return (
    <>
      {input.map((value, id) => {
        const pos = slotOf[id]
        return (
          <Block
            key={id}
            value={value}
            w={layout.w}
            h={layout.height(value)}
            depth={layout.depth}
            targetX={layout.x(pos)}
            status={statusFor(pos, step.op, step.focus, step.sortedFrom)}
            duration={duration}
          />
        )
      })}
    </>
  )
}

function Stage({ layout }: { layout: BoardLayout }) {
  const trace = useLab((s) => s.trace)
  const index = usePlayer((s) => s.index)
  const step = trace.steps[Math.min(index, trace.steps.length - 1)]
  const twoActive = step.focus.length === 2
  const mode: 'compare' | 'swap' | 'nosw' | 'none' = !twoActive
    ? 'none'
    : step.op === 'compare'
      ? 'compare'
      : step.op === 'swap'
        ? 'swap'
        : step.op === 'no-swap'
          ? 'nosw'
          : 'none'
  const focus = mode === 'none' ? [] : step.focus

  return (
    <>
      <Platform layout={layout} sortedFrom={step.sortedFrom} focus={focus} />
      <Blocks layout={layout} />
      <Indicators layout={layout} focus={focus} mode={mode} />
    </>
  )
}

export function LabScene() {
  const input = useLab((s) => s.input)
  const viewKey = useLab((s) => s.viewKey)
  const layout = useMemo(() => boardLayout(input), [input])
  const frame: Frame = {
    width: layout.total * 1.2 + 2.4,
    height: layout.hMax * 3 + 2.5,
    center: [0, layout.hMax * 0.42, 0],
  }

  return (
    <SceneCanvas frame={frame} viewKey={viewKey}>
      <Stage layout={layout} />
    </SceneCanvas>
  )
}
