import { categoryById, lessonById } from '../curriculum'
import { parseHash } from '../hooks/useHashRoute'

/**
 * In-app navigation memory. The hash router has no history API of its own, so this tracks the screens visited,
 * which lets the Android back button return to the real previous screen instead of leaving the app.
 */
const trail: string[] = []
let started = false
let replacing = false

export function startHistory() {
  if (started) return
  started = true
  trail.push(window.location.hash)
  window.addEventListener('hashchange', () => {
    const h = window.location.hash
    if (replacing) {
      replacing = false
      trail[trail.length - 1] = h // a replaced screen, not a new one
      return
    }
    if (trail.length >= 2 && trail[trail.length - 2] === h) trail.pop() // went back
    else if (trail[trail.length - 1] !== h) trail.push(h)
    if (trail.length > 100) trail.shift()
  })
}

export const hasPrevious = () => trail.length >= 2

/** The screen above this one: a lesson returns to its category, a category to the dashboard. */
export function parentHash(hash = window.location.hash): string {
  const r = parseHash(hash)
  if (r.kind === 'lesson') {
    const l = lessonById.get(r.id)
    return l && categoryById.has(l.categoryId) ? `#c-${l.categoryId}` : ''
  }
  return ''
}

/** One step back: the previous screen when there is one, otherwise the parent screen. Never leaves the app. */
export function goBack() {
  if (hasPrevious()) {
    window.history.back()
    return
  }
  const p = parentHash()
  replacing = true
  window.history.replaceState(null, '', p || window.location.pathname + window.location.search)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/** Swaps the current screen for another one without adding a history entry (a redirect). */
export function replaceHash(hash: string) {
  replacing = true
  window.history.replaceState(null, '', hash)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export const atRoot = () => parseHash(window.location.hash).kind === 'home'
