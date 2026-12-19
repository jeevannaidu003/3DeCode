export const MIN_LEN = 2
export const MAX_LEN = 16
export const MAX_ABS = 999

export type ParseResult = { ok: true; values: number[] } | { ok: false; error: string }

/** Accepts "5, 3 8;1", "[5,3,8]", etc. Integers only. */
export function parseArray(text: string): ParseResult {
  const cleaned = text.replace(/[\[\]\(\)]/g, ' ').trim()
  if (!cleaned) return { ok: false, error: 'Enter at least two integers.' }
  const parts = cleaned.split(/[\s,;]+/).filter(Boolean)
  const values: number[] = []
  for (const p of parts) {
    if (!/^[-+]?\d+$/.test(p)) return { ok: false, error: `"${p}" is not an integer.` }
    const v = Number(p)
    if (Math.abs(v) > MAX_ABS) return { ok: false, error: `Keep values between -${MAX_ABS} and ${MAX_ABS}.` }
    values.push(v)
  }
  if (values.length < MIN_LEN) return { ok: false, error: `Enter at least ${MIN_LEN} integers.` }
  if (values.length > MAX_LEN) return { ok: false, error: `At most ${MAX_LEN} values fit on the platform.` }
  return { ok: true, values }
}

export function randomArray(len = 8): number[] {
  return Array.from({ length: len }, () => 3 + Math.floor(Math.random() * 97))
}
