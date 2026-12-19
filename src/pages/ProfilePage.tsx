import { AppHeader } from '../components/layout/AppHeader'
import { useAuth } from '../store/auth'
import { CertificateSection } from './profile/CertificateSection'
import { LearningOverview } from './profile/LearningOverview'
import { ProfileCard } from './profile/ProfileCard'
import { btn, btnPrimary, Card } from './profile/ui'
import { useProfileData } from './profile/useProfileData'

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-lab-950">
      <AppHeader crumbs={[{ label: 'Profile' }]} />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8 space-y-8">{children}</main>
    </div>
  )
}

export function ProfilePage() {
  const user = useAuth((s) => s.user)
  const status = useAuth((s) => s.status)
  if (status === 'restoring') return <Shell><p className="text-sm text-zinc-400" role="status">Restoring your sign-in...</p></Shell>
  if (!user) {
    return (
      <Shell>
        <Card className="max-w-md space-y-3">
          <h1 className="text-xl font-semibold text-zinc-50">Your profile</h1>
          <p className="text-sm text-zinc-300">Log in or create an account to see your profile, your learning overview and your completion certificate. Progress you made as a guest on this device is kept and added to your account.</p>
          <a href="#account" className={btnPrimary}>Log in or create account</a>
        </Card>
      </Shell>
    )
  }
  return <Shell><ProfileContent /></Shell>
}

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

function ProfileContent() {
  const { stats, cert, profile, loading, error, reload, setProfile } = useProfileData()
  return (
    <>
      <nav className="flex flex-wrap gap-2 text-xs" aria-label="Profile sections">
        {([['profile-card', 'Profile'], ['learning', 'Learning overview'], ['certificate', 'Certificate']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => jump(id)} className="h-8 px-3 rounded-full border border-line text-zinc-300 hover:bg-lab-700">{label}</button>
        ))}
      </nav>

      <div id="profile-card" className="scroll-mt-4">
        <ProfileCard profile={profile} onProfile={setProfile} />
      </div>

      {error && (
        <Card className="space-y-2" >
          <p className="text-sm text-accent-red" role="alert">{stats ? 'Could not refresh your numbers.' : 'Could not load your learning overview.'} {error}</p>
          <button type="button" className={btn} onClick={() => void reload()}>Try again</button>
        </Card>
      )}
      {loading && !stats && <p className="text-sm text-zinc-400" role="status">Loading your progress from your account...</p>}
      {stats && <LearningOverview stats={stats} stale={!!error} />}
      {stats && cert && <CertificateSection cert={cert} stats={stats} onChanged={reload} />}
    </>
  )
}
