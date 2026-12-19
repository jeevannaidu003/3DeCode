import { useEffect, useState } from 'react'

/** A thin notice while the device has no connection. Lessons, progress and Python keep working offline. */
export function NetworkBanner() {
  const [online, setOnline] = useState(() => navigator.onLine !== false)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  if (online) return null
  return (
    <div role="status" className="fixed bottom-0 inset-x-0 z-40 bg-lab-800 border-t border-line px-4 py-2 text-center text-xs text-zinc-300" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
      You are offline. Lessons and progress still work and will sync when you reconnect.
    </div>
  )
}
