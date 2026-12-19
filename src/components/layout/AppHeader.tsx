import { Fragment, type ReactNode } from 'react'
import { useAuth } from '../../store/auth'
import { useSync } from '../../sync/engine'
import { useTheme } from '../../theme/theme'
import { LogoMark, Wordmark } from './Logo'

export interface Crumb {
  label: string
  href?: string
}

export function AppHeader({ crumbs, right }: { crumbs: Crumb[]; right?: ReactNode }) {
  const user = useAuth((s) => s.user)
  const syncStatus = useSync((s) => s.status)
  const theme = useTheme((s) => s.theme)
  const toggle = useTheme((s) => s.toggle)
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <header className="min-h-11 shrink-0 flex items-center gap-x-3 gap-y-1 flex-wrap px-4 py-1.5 border-b border-line bg-lab-900">
      <a href="#" className="flex items-center gap-2 rounded-md" aria-label="3DeCode home">
        <LogoMark className="h-6 w-6" />
        <Wordmark />
      </a>
      {crumbs.map((c, i) => (
        <Fragment key={i}>
          <span className="text-zinc-600" aria-hidden="true">/</span>
          {c.href ? (
            <a href={c.href} className="text-sm text-zinc-400 hover:text-zinc-100">
              {c.label}
            </a>
          ) : (
            <span className="text-sm text-zinc-200" aria-current="page">
              {c.label}
            </span>
          )}
        </Fragment>
      ))}
      <div className="ml-auto flex items-center gap-2">
        {right}
        {user ? (
          <a href="#profile" className="h-7 pl-1 pr-2.5 inline-flex items-center gap-1.5 rounded-md border border-line text-xs text-zinc-300 hover:bg-lab-700" title={`Profile: ${user.username} (${syncStatus})`} aria-label={`Profile of ${user.username}`}>
            <span aria-hidden="true" className="relative h-5 w-5 rounded-full bg-accent-cyan text-brand-on grid place-items-center text-[10px] font-bold uppercase">
              {user.username.slice(0, 1)}
              <span className={`absolute -right-0.5 -bottom-0.5 h-1.5 w-1.5 rounded-full ring-1 ring-[rgb(var(--bg-2))] ${syncStatus === 'synced' ? 'bg-accent-green' : syncStatus === 'error' ? 'bg-accent-red' : 'bg-accent-amber'}`} />
            </span>
            Profile
          </a>
        ) : (
          <a href="#account" className="h-7 px-2.5 inline-flex items-center rounded-md border border-line text-xs text-zinc-300 hover:bg-lab-700" title="Log in to save your progress">
            Log in
          </a>
        )}
        <button
          type="button"
          onClick={toggle}
          title={`Switch to ${next} mode`}
          aria-label={`Switch to ${next} mode`}
          className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-line text-zinc-300 hover:bg-lab-700 hover:text-zinc-50 transition-theme"
        >
          {theme === 'dark' ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.800A9 9 0 1 1 11.200 3a7 7 0 0 0 9.800 9.800Z" />
            </svg>
          )}
        </button>
        <a href="#lab" className="h-7 px-3 inline-flex items-center rounded-md bg-accent-cyan text-brand-on text-xs font-semibold hover:brightness-110">
          Lab
        </a>
      </div>
    </header>
  )
}
