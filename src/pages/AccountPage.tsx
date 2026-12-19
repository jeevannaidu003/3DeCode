import { useEffect, useState } from 'react'
import { AppHeader } from '../components/layout/AppHeader'
import { configProblem } from '../api/client'
import { goBack, replaceHash } from '../native/history'
import { PasswordInput } from '../components/PasswordInput'
import { useAuth } from '../store/auth'

const field = 'mt-1 h-11 w-full rounded-md border border-line bg-lab-800 px-3 text-base sm:text-sm text-zinc-100 outline-none focus:border-accent-cyan'
type Mode = 'login' | 'create'

export function AccountPage() {
  const user = useAuth((s) => s.user)
  const status = useAuth((s) => s.status)
  if (status === 'restoring') return <Shell><p className="text-sm text-zinc-400" role="status">Restoring your sign-in...</p></Shell>
  return <Shell>{user ? <ToProfile /> : <SignedOut />}</Shell>
}

/** Signed-in people manage their account on the Profile page. */
function ToProfile() {
  useEffect(() => {
    replaceHash('#profile')
  }, [])
  return <p className="text-sm text-zinc-400" role="status">Opening your profile...</p>
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-lab-950">
      <AppHeader crumbs={[{ label: 'Log in' }]} />
      <main className="mx-auto max-w-sm px-4 py-8 sm:py-12">{children}</main>
    </div>
  )
}

function SignedOut() {
  const busy = useAuth((s) => s.busy)
  const { login, register } = useAuth.getState()
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const problem = configProblem()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      if (mode === 'create') await register(username.trim(), password)
      else await login(username.trim(), password)
      goBack()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const tabs: [Mode, string][] = [['login', 'Log in'], ['create', 'Create account']]
  return (
    <form onSubmit={submit} className="rounded-lg border border-line bg-lab-900 p-5 space-y-4">
      {problem && (
        <p className="rounded-md border border-accent-amber/50 bg-accent-amber/10 p-3 text-xs text-zinc-200" role="alert">{problem}</p>
      )}
      <div className="flex rounded-md border border-line overflow-hidden text-sm" role="tablist">
        {tabs.map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError('') }} className={`flex-1 h-10 ${mode === m ? 'bg-lab-700 text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'}`}>
            {label}
          </button>
        ))}
      </div>
      <label className="block text-xs text-zinc-400">
        Username
        <input id="username" className={field} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required minLength={3} maxLength={32} />
      </label>
      <label className="block text-xs text-zinc-400">
        Password
        <PasswordInput id="password" className={field} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} enterKeyHint="go" required minLength={mode === 'login' ? 1 : 8} maxLength={128} />
      </label>
      {mode === 'create' && <p className="text-xs text-zinc-500">Password: at least 8 characters with a letter and a digit. No email or verification is needed. There is no password reset, so choose one you will remember. You can change it later in your Profile.</p>}
      {error && <p className="text-sm text-accent-red" role="alert">{error}</p>}
      <button type="submit" disabled={busy || !!problem} className="h-11 w-full rounded-md bg-accent-cyan text-brand-on text-sm font-semibold disabled:opacity-50">
        {busy ? 'Please wait...' : mode === 'create' ? 'Create account' : 'Log in'}
      </button>
      <p className="text-xs text-zinc-500">Progress you made as a guest on this device is kept and added to your account.</p>
    </form>
  )
}
