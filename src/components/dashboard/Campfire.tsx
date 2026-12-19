import { useEffect, useState } from 'react'
import type { FireStatus } from '../../store/progress'

/** How big the blaze is for a streak: starts as a small flame and grows slowly over about a month. */
export const blaze = (streak: number) => 0.3 + 0.7 * Math.min(streak, 30) / 30

const CSS = `
@keyframes cf-flick { 0%,100% { transform: scale(1, 1) skewX(0deg) } 25% { transform: scale(.96, 1.05) skewX(2deg) } 50% { transform: scale(1.03, .96) skewX(-2deg) } 75% { transform: scale(.97, 1.04) skewX(1deg) } }
@keyframes cf-spark { 0% { transform: translateY(0); opacity: 0 } 15% { opacity: 1 } 100% { transform: translateY(-70px); opacity: 0 } }
@keyframes cf-smoke { 0% { transform: translateY(0) scale(.7); opacity: 0 } 30% { opacity: .45 } 100% { transform: translateY(-46px) scale(1.5); opacity: 0 } }
.cf-flame { transform-origin: 100px 150px; transition: transform 1.6s cubic-bezier(.2,.8,.2,1), opacity 1s; }
.cf-flick { transform-origin: 100px 150px; animation: cf-flick 1.1s ease-in-out infinite; }
.cf-flick.b { animation-duration: .8s; animation-delay: -.3s }
.cf-flick.c { animation-duration: .65s; animation-delay: -.5s }
.cf-spark { animation: cf-spark 2.4s ease-out infinite }
.cf-smoke { animation: cf-smoke 4s ease-out infinite }
@media (prefers-reduced-motion: reduce) { .cf-flick, .cf-spark, .cf-smoke { animation: none } .cf-flame { transition: none } }
`

const SPARKS = [[88, 0], [112, 0.7], [100, 1.3], [78, 1.8], [122, 0.4], [95, 2.1]]

export function Campfire({ status, streak, className = 'w-full max-w-[260px]' }: { status: FireStatus; streak: number; className?: string }) {
  const lit = status === 'burning' || status === 'waiting'
  const target = status === 'waiting' ? blaze(streak) * 0.55 : status === 'burning' ? blaze(streak) : 0.05
  // start small after mount so the flame visibly rises to its size
  const [scale, setScale] = useState(0.1)
  useEffect(() => {
    const t = setTimeout(() => setScale(target), 120)
    return () => clearTimeout(t)
  }, [target])
  const sparks = lit ? Math.min(SPARKS.length, 1 + Math.floor(streak / 5)) : 0
  const logs = lit ? ['#6b4326', '#7d5130'] : status === 'out' ? ['#2b2b2e', '#333337'] : ['#4a3a2c', '#54402f']
  const label =
    status === 'burning' ? `Campfire burning, ${streak} day streak` : status === 'waiting' ? `Campfire burning low, study today to keep the ${streak} day streak` : status === 'out' ? 'Campfire is out, the streak was lost' : 'Campfire not lit yet'
  return (
    <svg viewBox="-10 0 220 210" role="img" aria-label={label} className={`${className} h-auto mx-auto`}>
      <style>{CSS}</style>
      <defs>
        <radialGradient id="cf-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff9a3c" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff9a3c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cf-outer" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ff5a1f" />
          <stop offset="100%" stopColor="#ffb347" />
        </linearGradient>
      </defs>
      {lit && <circle cx="100" cy="115" r={40 + 55 * scale} fill="url(#cf-glow)" style={{ transition: 'all 1.6s', opacity: status === 'waiting' ? 0.5 : 1 }} />}
      <ellipse cx="100" cy="165" rx="62" ry="9" fill="#000" opacity="0.35" />
      {status === 'out' && (
        <g>
          <ellipse cx="100" cy="156" rx="30" ry="6" fill="#3a3a3f" />
          {[0, 1.3, 2.6].map((d, i) => (
            <ellipse key={i} className="cf-smoke" cx={96 + i * 6} cy="146" rx="7" ry="5" fill="#8a8a93" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
      )}
      {lit && (
        <g className="cf-flame" style={{ transform: `scale(${scale})`, opacity: status === 'waiting' ? 0.8 : 1 }}>
          <g className="cf-flick">
            <path d="M100 38 C124 68 150 94 142 126 C136 150 118 158 100 158 C82 158 64 150 58 126 C50 94 78 80 100 38 Z" fill="url(#cf-outer)" />
          </g>
          <g className="cf-flick b">
            <path d="M100 76 C116 98 130 112 126 132 C122 148 112 154 100 154 C88 154 78 148 74 132 C70 112 88 102 100 76 Z" fill="#ffc94a" />
          </g>
          <g className="cf-flick c">
            <path d="M100 108 C108 120 114 128 111 140 C109 148 105 151 100 151 C95 151 91 148 89 140 C86 128 94 120 100 108 Z" fill="#fff3c4" />
          </g>
        </g>
      )}
      {SPARKS.slice(0, sparks).map(([x, d], i) => (
        <circle key={i} className="cf-spark" cx={x} cy="120" r="1.8" fill="#ffd36b" style={{ animationDelay: `${d}s` }} />
      ))}
      <g>
        <rect x="46" y="150" width="108" height="14" rx="7" fill={logs[0]} transform="rotate(-9 100 157)" />
        <rect x="46" y="150" width="108" height="14" rx="7" fill={logs[1]} transform="rotate(9 100 157)" />
        {lit && <circle cx="100" cy="156" r="8" fill="#ff7a2a" opacity={status === 'waiting' ? 0.5 : 0.9} />}
      </g>
      {[40, 58, 142, 160].map((x, i) => (
        <ellipse key={x} cx={x} cy={i % 2 ? 170 : 166} rx="11" ry="7" fill={i % 2 ? '#4b4d55' : '#5a5c65'} />
      ))}
    </svg>
  )
}
