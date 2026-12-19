/** 3DeCode mark: an open book with a code tag. Ink follows the theme, the blue stays the brand blue. */
export function LogoMark({ className = 'h-7 w-7', ink = 'rgb(var(--logo-ink))', blue = 'rgb(var(--brand-fill))' }: { className?: string; ink?: string; blue?: string }) {
  return (
    <svg viewBox="0 0 64 56" className={className} role="img" aria-label="3DeCode" fill="none">
      <path d="M6 14 5 44q-.2 2 2 2.500Q22 44 32 52q10-8 25-5.500 2.200-.5 2-2.500L58 14" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11 8q13-2 21 6 8-8 21-6l2 33q-14-3-23 5-9-8-23-5Z" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M5 46q13-4 27 6 14-10 27-6" stroke={blue} strokeWidth="3" strokeLinecap="round" />
      <path d="m24 21-6 6 6 6M40 21l6 6-6 6" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m34.500 19-5 16" stroke={blue} strokeWidth="3.500" strokeLinecap="round" />
    </svg>
  )
}

export function Wordmark({ className = 'text-[17px]' }: { className?: string }) {
  return (
    <span className={`font-extrabold tracking-tight leading-none ${className}`} style={{ color: 'rgb(var(--logo-ink))' }}>
      3D<span style={{ color: 'rgb(var(--brand-fill))' }}>e</span>Code
    </span>
  )
}
