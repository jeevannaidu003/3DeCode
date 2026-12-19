export interface BoardLayout {
  n: number
  w: number
  depth: number
  pitch: number
  total: number
  hMin: number
  hMax: number
  x: (i: number) => number
  height: (value: number) => number
}

/** Geometry for n blocks on the platform; shared by every 3D array lesson. */
export function boardLayout(values: number[]): BoardLayout {
  const n = Math.max(values.length, 1)
  const w = Math.min(1.15, (13 / n) * 0.8)
  const gap = w * 0.3
  const pitch = w + gap
  const total = pitch * n - gap
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const hMin = w * 0.85
  const hMaxBlock = w * 2.1
  const height = (v: number) => (hi === lo ? (hMin + hMaxBlock) / 2 : hMin + ((v - lo) / (hi - lo)) * (hMaxBlock - hMin))
  return {
    n,
    w,
    depth: w,
    pitch,
    total,
    hMin,
    hMax: hMaxBlock,
    x: (i) => (i - (n - 1) / 2) * pitch,
    height,
  }
}

export const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
