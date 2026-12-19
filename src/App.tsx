import { useHashRoute } from './hooks/useHashRoute'
import { Dashboard } from './pages/Dashboard'
import { CategoryPage, NotFound, PlannedPage } from './pages/CategoryPage'
import { GenericLessonPage } from './pages/GenericLessonPage'
import { BubbleLessonPage } from './pages/BubbleLessonPage'
import { PyLessonPage } from './pages/PyLessonPage'
import { LabPage } from './pages/LabPage'
import { AccountPage } from './pages/AccountPage'
import { ProfilePage } from './pages/ProfilePage'
import { lessonById } from './curriculum'
import { ExitDialog } from './components/layout/ExitDialog'
import { NetworkBanner } from './components/layout/NetworkBanner'
import { AppBoundary } from './components/layout/AppBoundary'

export default function App() {
  return (
    <AppBoundary>
      <Screen />
      <ExitDialog />
      <NetworkBanner />
    </AppBoundary>
  )
}

function Screen() {
  const route = useHashRoute()
  switch (route.kind) {
    case 'home':
      return <Dashboard />
    case 'lab':
      return <LabPage />
    case 'account':
      return <AccountPage />
    case 'profile':
      return <ProfilePage />
    case 'category':
      return <CategoryPage id={route.id} />
    case 'lesson': {
      const l = lessonById.get(route.id)
      if (!l) return <NotFound what={`lesson "${route.id}"`} />
      if (l.status === 'planned' || !l.live) return <PlannedPage id={l.id} />
      if (l.live.kind === 'bubble') return <BubbleLessonPage />
      if (l.live.kind === 'py') return <PyLessonPage key={l.id} lesson={l.live.py!} />
      return <GenericLessonPage key={l.id} def={l.live.def!} />
    }
    default:
      return <NotFound what={`#${route.hash}`} />
  }
}
