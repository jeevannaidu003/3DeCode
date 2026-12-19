import { useBackHandler } from '../../native/backStack'
import { exitApp } from '../../native/android'
import { useExit } from '../../native/exit'

/** Shown when back is pressed on the dashboard, so the app never closes by accident. */
export function ExitDialog() {
  const open = useExit((s) => s.open)
  const set = useExit((s) => s.set)
  useBackHandler(open, () => {
    set(false)
    return true
  })
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="exit-title" onClick={() => set(false)}>
      <div className="w-full max-w-sm rounded-xl border border-line bg-lab-900 p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="exit-title" className="text-base font-semibold text-zinc-50">Exit 3DeCode?</h2>
        <p className="mt-1 text-sm text-zinc-400">Your progress is saved.</p>
        <div className="mt-5 flex gap-3 justify-end">
          <button type="button" autoFocus onClick={() => set(false)} className="h-10 px-4 rounded-md border border-line text-sm text-zinc-200 hover:bg-lab-700">Stay</button>
          <button type="button" onClick={exitApp} className="h-10 px-4 rounded-md bg-accent-cyan text-sm font-semibold text-brand-on">Exit</button>
        </div>
      </div>
    </div>
  )
}
