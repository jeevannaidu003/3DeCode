import { currentTheme } from './theme'

/** Brand blue for 3D interaction accents (selection, pointers, info). */
export const BLUE = '#2F8DF0'
export const BLUE_GLOW = '#0878E8'
export const ORANGE = '#FF7A2A'

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/** Dark neutral surfaces (pads, rails, floors) get a pale equivalent in Light Mode; coloured states stay as they are. */
export function n(dark: string): string {
  if (currentTheme() === 'dark') return dark
  const c = hex(dark)
  const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255
  if (lum > 0.3) return dark
  const t = hex('#F6F9FD')
  return toHex(c.map((v, i) => v + (t[i] - v) * 0.88))
}

export interface StagePalette {
  bg: string
  ambient: number
  key: number
  fill: number
  warm: number
  env: number
  gridCell: string
  gridSection: string
  bloom: number
  vignette: number
}

export const stagePalette = (): StagePalette =>
  currentTheme() === 'dark'
    ? { bg: '#0A1424', ambient: 0.3, key: 2.4, fill: 40, warm: 18, env: 1, gridCell: '#18253B', gridSection: '#24375A', bloom: 0.5, vignette: 0.7 }
    : { bg: '#E6EDF6', ambient: 0.85, key: 1.7, fill: 12, warm: 4, env: 0.9, gridCell: '#CAD6E5', gridSection: '#B5C5DB', bloom: 0.12, vignette: 0.22 }

/** Metal reflects the dark studio in Dark Mode; in Light Mode surfaces are matte so they stay light. */
export const metal = (v: number) => (currentTheme() === 'dark' ? v : v * 0.15)
