import type { InputField, InputValues } from './types'

/** Parse "push 5, pop, peek" into validated operations. Throws a readable Error. */
export function parseOps(text: string, allowed: string[], withArg: string[], max = 16): { name: string; arg?: number }[] {
  const parts = text
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length === 0) throw new Error('Enter at least one operation.')
  if (parts.length > max) throw new Error(`At most ${max} operations fit in one run.`)
  return parts.map((p, i) => {
    const [name, ...rest] = p.split(/\s+/)
    const lower = name.toLowerCase()
    if (!allowed.includes(lower)) throw new Error(`Operation ${i + 1}: "${name}" is not one of ${allowed.join(', ')}.`)
    if (withArg.includes(lower)) {
      if (rest.length !== 1 || !/^[-+]?\d+$/.test(rest[0])) throw new Error(`Operation ${i + 1}: ${lower} needs one integer, e.g. "${lower} 7".`)
      const v = Number(rest[0])
      if (Math.abs(v) > 999) throw new Error('Keep values between -999 and 999.')
      return { name: lower, arg: v }
    }
    if (rest.length) throw new Error(`Operation ${i + 1}: ${lower} takes no argument.`)
    return { name: lower }
  })
}

export function numberFrom(values: InputValues, id: string): number {
  const v = values[id]
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('Enter a whole number for the target.')
  return Math.trunc(v)
}

export function arrayFrom(values: InputValues, id: string): number[] {
  const v = values[id]
  if (!Array.isArray(v)) throw new Error('Enter a list of integers.')
  return v
}

export function opsFrom(values: InputValues, id: string): string {
  const v = values[id]
  if (typeof v !== 'string') throw new Error('Enter operations separated by commas.')
  return v
}

export function fieldDefault(f: InputField, d: InputValues): string {
  const v = d[f.id]
  return Array.isArray(v) ? v.join(', ') : String(v ?? '')
}
