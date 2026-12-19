import { create } from 'zustand'

/**
 * Reusable playback controller. It knows nothing about bubble sort:
 * it only holds a step index over a trace of length `total`.
 * Any algorithm's trace can be driven by the same store shape.
 */
export interface PlayerState {
  total: number
  index: number
  playing: boolean
  /** Speed multiplier. 1 = one step per BASE_MS. */
  speed: number
  /** Bumps whenever a new trace is loaded, so views can reset. */
  epoch: number
  load: (total: number) => void
  next: () => void
  prev: () => void
  reset: () => void
  toEnd: () => void
  play: () => void
  pause: () => void
  toggle: () => void
  seek: (i: number) => void
  setSpeed: (s: number) => void
}

export const BASE_MS = 900

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export const usePlayer = create<PlayerState>((set, get) => ({
  total: 0,
  index: 0,
  playing: false,
  speed: 1,
  epoch: 0,
  load: (total) => set((s) => ({ total, index: 0, playing: false, epoch: s.epoch + 1 })),
  next: () => {
    const { index, total } = get()
    if (index >= total - 1) return set({ playing: false })
    set({ index: index + 1 })
  },
  prev: () => set((s) => ({ index: Math.max(0, s.index - 1), playing: false })),
  reset: () => set({ index: 0, playing: false }),
  toEnd: () => set((s) => ({ index: Math.max(0, s.total - 1), playing: false })),
  play: () => {
    const { index, total } = get()
    if (total === 0) return
    // Replay from the start if the trace already finished.
    set({ playing: true, index: index >= total - 1 ? 0 : index })
  },
  pause: () => set({ playing: false }),
  toggle: () => (get().playing ? get().pause() : get().play()),
  seek: (i) => set((s) => ({ index: clamp(i, 0, Math.max(0, s.total - 1)), playing: false })),
  setSpeed: (speed) => set({ speed }),
}))
