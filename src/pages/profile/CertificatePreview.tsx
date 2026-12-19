import { LogoMark } from '../../components/layout/Logo'

const NAVY = '#0B2348'
const BLUE = '#0878E8'
const SLATE = '#475569'
const MUTED = '#738096'
const SERIF = "Georgia, 'Times New Roman', serif"
const SANS = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"

/** On-screen preview of the PDF: the same layout on white paper in both themes. The PDF itself is made by the server. */
export function CertificatePreview({ name, locked, certificateId, issuedAt, totalLessons }: { name: string; locked: boolean; certificateId?: string; issuedAt?: string; totalLessons: number }) {
  const shown = name.trim() || 'Your Name'
  const size = Math.max(22, Math.min(44, 760 / (shown.length * 0.52)))
  const date = issuedAt ? new Date(issuedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Issue date'
  return (
    <div className="relative rounded-md overflow-hidden shadow-lg ring-1 ring-black/10 bg-white" style={locked ? { filter: 'grayscale(0.85)' } : undefined}>
      <svg viewBox="0 0 842 595" className="block w-full h-auto" role="img" aria-label={locked ? 'Locked certificate preview' : `Certificate of completion for ${shown}`}>
        <rect width="842" height="595" fill="#fff" />
        <rect x="20" y="20" width="802" height="555" fill="none" stroke={NAVY} strokeWidth="2.4" />
        <rect x="29" y="29" width="784" height="537" fill="none" stroke={BLUE} strokeWidth="0.7" />
        {[[29, 29, 1, 1], [813, 29, -1, 1], [29, 566, 1, -1], [813, 566, -1, -1]].map(([x, y, dx, dy], i) => (
          <path key={i} d={`M${x + dx * 34} ${y}H${x}V${y + dy * 34}`} fill="none" stroke={BLUE} strokeWidth="3" />
        ))}
        <svg x="395" y="42" width="52" height="46" viewBox="0 0 64 56">
          <LogoMark ink={NAVY} blue={BLUE} className="" />
        </svg>
        <text x="421" y="123" textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="22" fill={NAVY}>3D<tspan fill={BLUE}>e</tspan>Code</text>
        <text x="421" y="182" textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="27" letterSpacing="5" fill={NAVY}>CERTIFICATE OF COMPLETION</text>
        <path d="M351 197H413M429 197H491" stroke={BLUE} strokeWidth="1.2" />
        <path d="M421 192.500 425.500 197 421 201.500 416.500 197Z" fill={BLUE} />
        <text x="421" y="233" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize="16" fill={SLATE}>This certificate is proudly presented to</text>
        <text x="421" y="288" textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize={size} fill={locked ? '#94a3b8' : NAVY}>{shown}</text>
        <path d="M221 300H621" stroke={BLUE} strokeWidth="0.9" />
        <text x="421" y="334" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize="15" fill={SLATE}>For successfully completing the</text>
        <text x="421" y="366" textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="20" letterSpacing="1.4" fill={NAVY}>DATA STRUCTURES AND ALGORITHMS USING PYTHON</text>
        <text x="421" y="392" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize="15" fill={SLATE}>learning curriculum on the 3DeCode platform.</text>
        <text x="421" y="413" textAnchor="middle" fontFamily={SANS} fontSize="10" fill={MUTED}>All {totalLessons} lessons completed</text>
        <path d="M75 483H275M567 483H767" stroke={NAVY} strokeWidth="0.8" />
        <text x="175" y="475" textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize="14" fill={NAVY}>{date}</text>
        <text x="667" y="474" textAnchor="middle" fontFamily={SANS} fontWeight="700" fontSize="12.500" fill={NAVY}>{certificateId ?? '3DC-XXXX-XXXX-XXXX'}</text>
        <text x="175" y="497" textAnchor="middle" fontFamily={SANS} fontWeight="700" fontSize="8" letterSpacing="2" fill={MUTED}>ISSUE DATE</text>
        <text x="667" y="497" textAnchor="middle" fontFamily={SANS} fontWeight="700" fontSize="8" letterSpacing="2" fill={MUTED}>CERTIFICATE ID</text>
        <circle cx="421" cy="465" r="40" fill={NAVY} />
        <circle cx="421" cy="465" r="35" fill="none" stroke={BLUE} strokeWidth="1.4" />
        <svg x="405" y="445" width="32" height="28" viewBox="0 0 64 56">
          <LogoMark ink="#fff" blue="#73B8FF" className="" />
        </svg>
        <text x="421" y="498" textAnchor="middle" fontFamily={SANS} fontWeight="700" fontSize="5.500" letterSpacing="1.6" fill="#fff">ISSUED</text>
        <text x="421" y="530" textAnchor="middle" fontFamily={SANS} fontWeight="700" fontSize="8.500" letterSpacing="2.2" fill={NAVY}>ISSUED BY 3DECODE LEARNING PLATFORM</text>
        <text x="421" y="546" textAnchor="middle" fontFamily={SANS} fontSize="7.500" fill={MUTED}>A certificate of completion from the 3DeCode learning platform. It is not an accredited academic qualification.</text>
      </svg>
      {locked && (
        <div className="absolute inset-0 bg-white/40">
          <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-[#0B2348] px-3 py-1.5 text-white text-xs font-semibold shadow-lg">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Locked
          </div>
        </div>
      )}
    </div>
  )
}
