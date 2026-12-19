import { useState } from 'react'
import { PasswordInput } from '../../components/PasswordInput'
import { authed, useAuth } from '../../store/auth'
import { syncNow, useSync, type SyncStatus } from '../../sync/engine'
import type { ProfileRes } from './useProfileData'
import { btn, btnPrimary, Card, field, Msg } from './ui'

const STATUS: Record<SyncStatus, { label: string; tone: string }> = {
  guest: { label: 'Saved on this device only', tone: 'text-zinc-400' },
  synced: { label: 'Synced to your account', tone: 'text-accent-green' },
  pending: { label: 'Changes waiting to sync', tone: 'text-accent-amber' },
  syncing: { label: 'Syncing...', tone: 'text-zinc-400' },
  offline: { label: 'Offline. Saved on this device, will sync when you are back online', tone: 'text-accent-amber' },
  error: { label: 'Could not sync. Your progress is safe on this device', tone: 'text-accent-red' },
}

export function ProfileCard({ profile, onProfile }: { profile: ProfileRes | null; onProfile: (p: ProfileRes) => void }) {
  const user = useAuth((s) => s.user)!
  const logout = useAuth((s) => s.logout)
  const sync = useSync()
  const [open, setOpen] = useState<'' | 'edit' | 'password' | 'delete'>('')
  const [confirmOut, setConfirmOut] = useState(false)
  const [name, setName] = useState('')
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const shownName = profile?.profile.displayName?.trim() || user.username
  const st = STATUS[sync.status]
  const toggle = (k: typeof open) => {
    setOpen(open === k ? '' : k)
    setMsg(null)
    if (k === 'edit') setName(profile?.profile.displayName ?? '')
    setCur('')
    setNext('')
    setAgain('')
  }
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    void run(async () => {
      const clean = name.replace(/\s+/g, ' ').trim()
      const r = await authed<ProfileRes>('/api/users/profile', { displayName: clean || null }, 'PUT')
      onProfile(r)
      setOpen('')
      setMsg({ ok: true, text: 'Profile name saved.' })
    })
  }
  const changePassword = (e: React.FormEvent) => {
    e.preventDefault()
    void run(async () => {
      if (next !== again) throw new Error('The new password and its confirmation do not match.')
      if (next === cur) throw new Error('Choose a new password that is different from the current one.')
      await authed('/api/auth/password', { currentPassword: cur, newPassword: next })
      setOpen('')
      setCur('')
      setNext('')
      setAgain('')
      setMsg({ ok: true, text: 'Password changed. Your other devices have been signed out.' })
    })
  }
  const deleteAccount = (e: React.FormEvent) => {
    e.preventDefault()
    void run(async () => {
      await authed('/api/users/account', { password: cur }, 'DELETE')
      await logout()
    })
  }

  return (
    <Card className="space-y-4">
     <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] gap-5">
      <div className="space-y-4 min-w-0">
      <div className="flex items-start gap-4">
        <div aria-hidden="true" className="h-14 w-14 shrink-0 rounded-full bg-accent-cyan text-brand-on grid place-items-center text-2xl font-bold uppercase">{shownName.slice(0, 1)}</div>
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Profile</div>
          <h1 className="text-2xl font-semibold text-zinc-50 break-words">{shownName}</h1>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-zinc-500">Username</dt>
            <dd className="text-zinc-100 break-all">{user.username}</dd>
            {profile?.user.email && (
              <>
                <dt className="text-zinc-500">Email</dt>
                <dd className="text-zinc-100 break-all">{profile.user.email}</dd>
              </>
            )}
            {profile?.user.createdAt && (
              <>
                <dt className="text-zinc-500">Member since</dt>
                <dd className="text-zinc-100">{new Date(profile.user.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
              </>
            )}
          </dl>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} aria-expanded={open === 'edit'} onClick={() => toggle('edit')}>Edit profile</button>
        <button type="button" className={btn} aria-expanded={open === 'password'} onClick={() => toggle('password')}>Change password</button>
      </div>

      {open === 'edit' && (
        <form onSubmit={saveProfile} className="space-y-3 rounded-md border border-line bg-lab-800 p-3">
          <label className="block text-xs text-zinc-400">
            Profile name
            <input id="profile-name" className={field} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={user.username} autoComplete="name" />
          </label>
          <p className="text-xs text-zinc-500">Shown on your profile. Leave it empty to use your username. Your username cannot be changed.</p>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Saving...' : 'Save'}</button>
            <button type="button" className={btn} onClick={() => toggle('edit')}>Cancel</button>
          </div>
        </form>
      )}

      {open === 'password' && (
        <form onSubmit={changePassword} className="space-y-3 rounded-md border border-line bg-lab-800 p-3">
          <label className="block text-xs text-zinc-400">Current password<PasswordInput id="pw-current" className={field} value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required /></label>
          <label className="block text-xs text-zinc-400">New password<PasswordInput id="pw-new" className={field} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <label className="block text-xs text-zinc-400">Confirm new password<PasswordInput id="pw-confirm" className={field} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <p className="text-xs text-zinc-500">At least 8 characters with a letter and a digit. There is no password reset, so keep it somewhere safe.</p>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Please wait...' : 'Change password'}</button>
            <button type="button" className={btn} onClick={() => toggle('password')}>Cancel</button>
          </div>
        </form>
      )}
      {msg && <Msg ok={msg.ok}>{msg.text}</Msg>}
      </div>

      <div className="md:border-l md:border-line md:pl-5 border-t border-line pt-3 md:border-t-0 md:pt-0 space-y-2 self-start">
        <p className={`text-xs ${st.tone}`} role="status">
          {st.label}
          {sync.lastSyncAt && sync.status === 'synced' ? ` (${new Date(sync.lastSyncAt).toLocaleTimeString()})` : ''}
        </p>
        {sync.error && sync.status === 'error' && <p className="text-xs text-zinc-500">{sync.error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void syncNow()} disabled={sync.status === 'syncing'} className={btn}>Sync now</button>
          {!confirmOut ? (
            <button type="button" onClick={() => (sync.dirty ? setConfirmOut(true) : void logout())} className={btn}>Log out</button>
          ) : (
            <span className="flex flex-wrap items-center gap-2 text-xs text-accent-amber">
              Unsynced changes on this device will be lost.
              <button type="button" onClick={() => void logout()} className="h-9 px-3 rounded-md border border-accent-amber/60 text-zinc-100">Log out anyway</button>
              <button type="button" onClick={() => setConfirmOut(false)} className="h-9 px-3 rounded-md border border-line text-zinc-200">Cancel</button>
            </span>
          )}
        </div>
      </div>

     </div>

      <div className="border-t border-line pt-3">
        <button type="button" className="text-xs text-accent-red underline underline-offset-2" aria-expanded={open === 'delete'} onClick={() => toggle('delete')}>Delete my account</button>
        {open === 'delete' && (
          <form onSubmit={deleteAccount} className="mt-3 space-y-3 rounded-md border border-accent-red/40 bg-lab-800 p-3">
            <p className="text-xs text-zinc-300">This permanently deletes your account, synced progress and any certificate. Enter your password to confirm.</p>
            <label className="block text-xs text-zinc-400">Password<PasswordInput id="del-password" className={field} value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required /></label>
            <button type="submit" disabled={busy} className="h-10 px-4 rounded-md bg-accent-red text-sm font-semibold text-brand-on disabled:opacity-50">{busy ? 'Please wait...' : 'Delete my account'}</button>
          </form>
        )}
      </div>
    </Card>
  )
}
