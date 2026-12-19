import { isNative } from '../../native/android'

/** Served from public/downloads/. BASE_URL keeps the path correct on any static host. */
export const APK_URL = `${import.meta.env.BASE_URL}downloads/3DeCode.apk`
export const APK_FILENAME = '3DeCode.apk'

function AndroidIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.523 15.341a.998.998 0 1 1 0-1.996.998.998 0 0 1 0 1.996m-11.046 0a.998.998 0 1 1 0-1.996.998.998 0 0 1 0 1.996m11.4-6.02 1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.568.152L17.14 8.94A12.4 12.4 0 0 0 12 7.86c-1.87 0-3.63.4-5.14 1.08L4.846 5.446a.416.416 0 0 0-.568-.152.416.416 0 0 0-.152.567l1.997 3.46C2.69 11.186.343 14.66 0 18.761h24c-.344-4.1-2.69-7.575-6.123-9.44" />
    </svg>
  )
}

function DownloadIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  )
}

export function SiteFooter() {
  // Inside the installed Android app the download prompt is pointless, so only the notice shows.
  const native = isNative()

  return (
    <footer className="mt-4 border-t border-line" aria-label="Site footer">
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
        {!native && (
          <section
            aria-labelledby="android-download-heading"
            className="group relative overflow-hidden rounded-lg border border-line bg-lab-900 p-6 sm:p-8 transition-colors duration-200 hover:border-accent-cyan/40"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent-cyan/10 blur-3xl transition-opacity duration-300 opacity-70 group-hover:opacity-100"
            />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4 min-w-0">
                <div className="shrink-0 grid h-12 w-12 place-items-center rounded-lg border border-line bg-lab-800 text-accent-green">
                  <AndroidIcon className="h-7 w-7" />
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-brand">Official Android Application</span>
                  <h2 id="android-download-heading" className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-zinc-50">
                    Take 3DeCode Anywhere
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-zinc-400 leading-relaxed">
                    Experience interactive Data Structures and Algorithms learning on your Android device. Download the official 3DeCode app for a seamless mobile learning experience.
                  </p>
                </div>
              </div>

              <div className="shrink-0 flex flex-col items-stretch md:items-end gap-2">
                <a
                  href={APK_URL}
                  download={APK_FILENAME}
                  type="application/vnd.android.package-archive"
                  className="inline-flex h-12 items-center justify-center gap-2.5 rounded-md bg-accent-cyan px-6 text-sm font-semibold text-brand-on shadow-sm transition duration-200 hover:brightness-110 hover:-translate-y-px active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <AndroidIcon className="h-5 w-5" />
                  Download Android App
                  <DownloadIcon className="h-4 w-4 opacity-80 transition-transform duration-200 group-hover:translate-y-0.5 motion-reduce:transition-none" />
                </a>
                <p className="text-center md:text-right text-xs text-zinc-500">Android only | APK installation required</p>
              </div>
            </div>
          </section>
        )}

        <div className="space-y-3 text-center sm:text-left">
          <p className="text-sm font-medium text-zinc-300">© 2026 3DeCode. All Rights Reserved.</p>
          <p className="max-w-3xl text-xs text-zinc-400 leading-relaxed">
            3DeCode is an original educational software platform. Its design, interface, branding, content, and original implementation are protected by applicable intellectual property laws. Unauthorized copying, reproduction, redistribution, modification, or commercial use of any part of this platform without prior written permission is prohibited.
          </p>
          <p className="text-xs italic text-zinc-500">
            Designed and developed with dedication to making Data Structures and Algorithms learning interactive and accessible.
          </p>
        </div>
      </div>
    </footer>
  )
}
