import { useEffect, useState } from 'react'

export type Route =
  | { kind: 'home' }
  | { kind: 'lab' }
  | { kind: 'account' }
  | { kind: 'profile' }
  | { kind: 'category'; id: string }
  | { kind: 'lesson'; id: string }
  | { kind: 'missing'; hash: string }

/** Hash names use only ASCII letters, digits and hyphens: "#c-arrays", "#l-sorting-bubble-sort". */
export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '')
  if (!h) return { kind: 'home' }
  if (h === 'lab') return { kind: 'lab' }
  if (h === 'account') return { kind: 'account' }
  if (h === 'profile') return { kind: 'profile' }
  if (h.startsWith('c-')) return { kind: 'category', id: h.slice(2) }
  if (h.startsWith('l-')) return { kind: 'lesson', id: h.slice(2) }
  return { kind: 'missing', hash: h }
}

export const hrefCategory = (id: string) => `#c-${id}`
export const hrefLesson = (id: string) => `#l-${id}`

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
