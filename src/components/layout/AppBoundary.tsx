import { Component, type ReactNode } from 'react'

/** Last line of defence against a blank screen: shows a message and a way to reload. */
export class AppBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="min-h-screen flex items-center justify-center bg-lab-950 p-6 text-center">
        <div className="max-w-sm space-y-3">
          <h1 className="text-lg font-semibold text-zinc-50">Something went wrong</h1>
          <p className="text-sm text-zinc-400">Your progress is saved. Reload to continue.</p>
          <button type="button" onClick={() => (window.location.hash = '', window.location.reload())} className="h-10 px-4 rounded-md bg-accent-cyan text-sm font-semibold text-brand-on">Reload</button>
        </div>
      </div>
    )
  }
}
