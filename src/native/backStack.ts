import { useEffect, useRef } from 'react'

/**
 * Things that should react to the Android back button before the page changes: a dialog closing, a lesson tab
 * returning to the code tab. The most recently registered handler runs first; returning true means "handled".
 */
type Handler = () => boolean | void
const stack: Handler[] = []

export function pushBackHandler(fn: Handler): () => void {
  stack.push(fn)
  return () => {
    const i = stack.lastIndexOf(fn)
    if (i >= 0) stack.splice(i, 1)
  }
}

/** Runs the newest handler that claims the event. */
export function runBackHandlers(): boolean {
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i]() === true) return true
  return false
}

/** While `active` is true, back presses go to `fn` first. */
export function useBackHandler(active: boolean, fn: Handler) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!active) return
    return pushBackHandler(() => ref.current())
  }, [active])
}
