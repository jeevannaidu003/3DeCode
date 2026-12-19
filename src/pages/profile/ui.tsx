import type { ReactNode } from 'react'

export const field = 'mt-1 h-11 w-full rounded-md border border-line bg-lab-800 px-3 text-base sm:text-sm text-zinc-100 outline-none focus:border-accent-cyan'
export const btn = 'h-10 px-4 rounded-md border border-line text-sm text-zinc-200 hover:bg-lab-700 disabled:opacity-50 inline-flex items-center justify-center'
export const btnPrimary = 'h-10 px-4 rounded-md bg-accent-cyan text-sm font-semibold text-brand-on hover:brightness-110 disabled:opacity-50 inline-flex items-center justify-center'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-line bg-lab-900 p-4 sm:p-5 ${className}`}>{children}</div>
}

export function SectionTitle({ id, kicker, title, note }: { id: string; kicker: string; title: string; note?: string }) {
  return (
    <div id={id} className="scroll-mt-4">
      <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{kicker}</div>
      <h2 className="text-xl font-semibold text-zinc-50 mt-0.5">{title}</h2>
      {note && <p className="text-sm text-zinc-400 mt-1">{note}</p>}
    </div>
  )
}

export function Msg({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <p className={`text-sm ${ok ? 'text-accent-green' : 'text-accent-red'}`} role="alert">{children}</p>
}
