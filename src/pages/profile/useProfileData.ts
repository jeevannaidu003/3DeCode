import { useCallback, useEffect, useRef, useState } from 'react'
import { authed } from '../../store/auth'
import { syncNow, useSync } from '../../sync/engine'

export interface CategoryStat { id: string; title: string; total: number; completed: number; remaining: number; percentage: number; complete: boolean }
export interface Stats {
  curriculumVersion: string
  totalLessons: number
  completedLessons: number
  remainingLessons: number
  percentage: number
  totalCategories: number
  completedCategories: number
  status: 'not_started' | 'in_progress' | 'completed'
  categories: CategoryStat[]
}
export interface CertRecord { certificateId: string; displayName: string; courseTitle: string; curriculumVersion: string; completedLessons: number; totalLessons: number; completionStatus: 'completed'; issuedAt: string }
export interface CertStatus {
  curriculumVersion: string
  courseTitle: string
  eligibility: { eligible: boolean; completedLessons: number; totalLessons: number; remainingLessons: number; percentage: number }
  displayName: string | null
  suggestedName: string | null
  certificate: CertRecord | null
  earlier: CertRecord[]
}
export interface ProfileRes {
  user: { id: number; username: string; email: string | null; createdAt: string }
  profile: { displayName: string | null }
}

/**
 * Loads the profile, the learning statistics and the certificate status from the server (the database is the source of truth).
 * Pending changes from this device are pushed first, and everything reloads after each completed sync, so the numbers
 * here match what any other device of the account will show.
 */
export function useProfileData() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [cert, setCert] = useState<CertStatus | null>(null)
  const [profile, setProfile] = useState<ProfileRes | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const lastSyncAt = useSync((s) => s.lastSyncAt)
  const alive = useRef(true)

  const reload = useCallback(async () => {
    try {
      const [s, c, p] = await Promise.all([authed<Stats>('/api/learning/stats'), authed<CertStatus>('/api/certificate'), authed<ProfileRes>('/api/users/profile')])
      if (!alive.current) return
      setStats(s)
      setCert(c)
      setProfile(p)
      setError(null)
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (alive.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    alive.current = true
    void syncNow().catch(() => undefined) // push anything waiting on this device; a finished sync triggers the reload below
    return () => {
      alive.current = false
    }
  }, [])
  useEffect(() => {
    void reload()
  }, [reload, lastSyncAt])

  return { stats, cert, profile, loading, error, reload, setProfile, setCert }
}
