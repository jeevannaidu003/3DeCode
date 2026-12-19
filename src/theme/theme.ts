import { create } from 'zustand'

export type Theme = 'dark' | 'light'
const KEY = 'decode-theme-v1'

function read(): Theme {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark' // dark is the default on first visit
  } catch {
    return 'dark'
  }
}

function apply(t: Theme, animate: boolean) {
  const el = document.documentElement
  if (animate) {
    el.classList.add('theme-anim')
    window.setTimeout(() => el.classList.remove('theme-anim'), 320)
  }
  el.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#F5F7FA' : '#0B1220')
}

interface ThemeState {
  theme: Theme
  toggle: () => void
  /** Set a theme directly (used when another device changed it). */
  set: (t: Theme) => void
}

function commit(t: Theme) {
  try {
    localStorage.setItem(KEY, t)
  } catch {
    /* not saved */
  }
  apply(t, true)
}

export const useTheme = create<ThemeState>((set, get) => ({
  theme: read(),
  set: (t) => {
    if (get().theme === t) return
    commit(t)
    set({ theme: t })
  },
  toggle: () => {
    const t: Theme = get().theme === 'dark' ? 'light' : 'dark'
    commit(t)
    set({ theme: t })
  },
}))

/** Called once before the first render so there is no flash of the wrong theme. */
export function initTheme() {
  apply(useTheme.getState().theme, false)
}

export const currentTheme = (): Theme => useTheme.getState().theme
