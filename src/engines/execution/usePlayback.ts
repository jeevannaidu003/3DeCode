import { useEffect } from 'react'
import { BASE_MS, usePlayer } from './player'

/** Drives `next()` on a timer while playing. Mount once per lab. */
export function usePlayback() {
  const playing = usePlayer((s) => s.playing)
  const speed = usePlayer((s) => s.speed)

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => usePlayer.getState().next(), BASE_MS / speed)
    return () => window.clearInterval(id)
  }, [playing, speed])
}
