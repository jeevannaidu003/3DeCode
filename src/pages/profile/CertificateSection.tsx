import { useEffect, useState } from 'react'
import { authed, authedBlob } from '../../store/auth'
import { saveFile } from '../../native/files'
import { CertificatePreview } from './CertificatePreview'
import type { CertRecord, CertStatus, Stats } from './useProfileData'
import { btn, btnPrimary, Card, field, Msg, SectionTitle } from './ui'

const fileName = (c: CertRecord) => `3DeCode-Certificate-${c.certificateId}.pdf`
const issued = (c: CertRecord) => new Date(c.issuedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

export function CertificateSection({ cert, stats, onChanged }: { cert: CertStatus; stats: Stats; onChanged: () => Promise<void> }) {
  const saved = cert.displayName ?? cert.suggestedName ?? ''
  const [name, setName] = useState(saved)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState<'' | 'save' | 'generate' | 'download'>('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => {
    if (!touched) setName(saved) // follow the server until the person starts typing
  }, [saved, touched])

  const e = cert.eligibility
  const c = cert.certificate
  const locked = !e.eligible && !c
  const firstOpen = stats.categories.find((x) => !x.complete)
  const clean = name.replace(/\s+/g, ' ').trim()
  const dirty = clean !== (cert.displayName ?? '')

  const run = async (kind: typeof busy, fn: () => Promise<void>) => {
    setBusy(kind)
    setMsg(null)
    try {
      await fn()
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : String(err) })
    } finally {
      setBusy('')
    }
  }

  const download = async (rec: CertRecord) => {
    const blob = await authedBlob(`/api/certificate/pdf?id=${encodeURIComponent(rec.certificateId)}`)
    const how = await saveFile(blob, fileName(rec))
    if (how === 'downloaded') setMsg({ ok: true, text: 'Your certificate PDF has been downloaded.' })
    else if (how === 'shared') setMsg({ ok: true, text: 'Choose where to save or share your certificate.' })
  }

  const saveName = () =>
    run('save', async () => {
      await authed('/api/certificate/name', { displayName: clean }, 'PUT')
      setTouched(false)
      await onChanged()
      setMsg({ ok: true, text: c ? 'Name saved. Download your certificate again to get the updated PDF.' : 'Name saved.' })
    })

  const generate = () =>
    run('generate', async () => {
      const r = await authed<{ certificate: CertRecord }>('/api/certificate/issue', clean ? { displayName: clean } : {})
      setTouched(false)
      await onChanged()
      await download(r.certificate)
    })

  return (
    <section aria-labelledby="certificate-title" className="space-y-4">
      <SectionTitle id="certificate" kicker="Achievements" title="DSA completion certificate" note="Awarded when you complete every lesson of the curriculum. The server checks your saved progress before it issues the certificate." />
      <Card className="space-y-5">
        <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5 items-start">
          <CertificatePreview name={name || cert.suggestedName || ''} locked={locked} certificateId={c?.certificateId} issuedAt={c?.issuedAt} totalLessons={c?.totalLessons ?? e.totalLessons} />
          <div className="space-y-4 min-w-0">
            {locked ? (
              <div className="space-y-3" id="certificate-title">
                <div className="flex items-center gap-2 text-zinc-100 font-semibold">
                  <svg viewBox="0 0 24 24" className="h-5 w-5 text-accent-amber" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                  Certificate locked
                </div>
                <div className="h-2.5 rounded-full bg-lab-700 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={e.percentage} aria-label="Progress towards the certificate">
                  <div className="h-full rounded-full bg-accent-cyan" style={{ width: `${e.percentage}%` }} />
                </div>
                <p className="text-sm text-zinc-200 tabular-nums">
                  {e.percentage}% complete: <strong>{e.completedLessons}</strong> of <strong>{e.totalLessons}</strong> lessons, <strong>{e.remainingLessons}</strong> remaining.
                </p>
                <p className="text-sm text-zinc-400">Complete all {e.totalLessons} lessons to unlock your certificate. Partly finished, visited or bookmarked lessons do not count.</p>
                <a href={firstOpen ? `#c-${firstOpen.id}` : '#'} className={btnPrimary}>Continue learning</a>
              </div>
            ) : (
              <div className="space-y-3" id="certificate-title">
                <div className="flex items-center gap-2 text-accent-green font-semibold">
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m4 10.500 4 4 8-9" />
                  </svg>
                  {c ? 'Certificate issued' : 'Certificate unlocked'}
                </div>
                {c ? (
                  <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                    <dt className="text-zinc-500">Certificate ID</dt>
                    <dd className="text-zinc-100 font-mono text-xs sm:text-sm break-all">{c.certificateId}</dd>
                    <dt className="text-zinc-500">Issued</dt>
                    <dd className="text-zinc-100">{issued(c)}</dd>
                    <dt className="text-zinc-500">Lessons</dt>
                    <dd className="text-zinc-100">{c.completedLessons} of {c.totalLessons} completed</dd>
                  </dl>
                ) : (
                  <p className="text-sm text-zinc-300">You completed all {e.totalLessons} lessons. Check the name below, then generate your certificate.</p>
                )}
                {c && !e.eligible && <p className="text-xs text-zinc-400">Your certificate stays valid even if progress changes later.</p>}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs text-zinc-400">
                Certificate display name
                <input id="cert-name" className={field} value={name} maxLength={60} autoComplete="off" onChange={(ev) => { setName(ev.target.value); setTouched(true); setMsg(null) }} placeholder="Name to print on the certificate" />
              </label>
              <p className="text-xs text-zinc-500">Printed on the certificate only. It does not change your username or profile name. Letters, spaces, dots, apostrophes and hyphens.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} disabled={busy !== '' || !dirty || clean.length < 2} onClick={saveName}>{busy === 'save' ? 'Saving...' : 'Save name'}</button>
                {!locked && !c && (
                  <button type="button" className={btnPrimary} disabled={busy !== '' || (clean.length < 2 && !cert.suggestedName)} onClick={generate}>{busy === 'generate' ? 'Generating...' : 'Generate certificate'}</button>
                )}
                {c && (
                  <button type="button" className={btnPrimary} disabled={busy !== ''} onClick={() => void run('download', () => download(c))}>{busy === 'download' ? 'Preparing PDF...' : 'Download PDF'}</button>
                )}
              </div>
              {msg && <Msg ok={msg.ok}>{msg.text}</Msg>}
            </div>
          </div>
        </div>

        {cert.earlier.length > 0 && (
          <div className="border-t border-line pt-4 space-y-2">
            <h3 className="text-sm font-semibold text-zinc-100">Earlier certificates</h3>
            <p className="text-xs text-zinc-400">Issued for an earlier version of the curriculum. They remain yours.</p>
            <ul className="space-y-2">
              {cert.earlier.map((r) => (
                <li key={r.certificateId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-zinc-200"><span className="font-mono text-xs">{r.certificateId}</span> <span className="text-zinc-500">issued {issued(r)}</span></span>
                  <button type="button" className={btn} disabled={busy !== ''} onClick={() => void run('download', () => download(r))}>Download PDF</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </section>
  )
}
