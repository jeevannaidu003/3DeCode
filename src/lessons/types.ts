import type { ComponentType } from 'react'
import type { CodeLine } from '../engines/execution/types'

export type Primitive = number | boolean | string | null | undefined

/**
 * One executed Python line. Rule for lesson authors: each step is exactly one
 * line-execution event, so the number of steps on a line equals the number of
 * times real Python executes it. Tests enforce this against CPython.
 */
export interface GStep<V = unknown> {
  line: number
  op: string
  explain: string
  vars: Record<string, Primitive>
  strip?: { label: string; cells: (string | number)[]; hot?: number[]; done?: number[]; dim?: number[] }
  view: V
}

export interface VerifySpec {
  /** The displayed source, joined by newlines. */
  source: string
  /** Runs before tracing starts (builds inputs). */
  setup: string
  /** Runs under tracing and must assign OUT (JSON-serialisable). */
  driver: string
  expectOut: unknown
  /** Lines that real Python does not report as line events inside the call (headers etc.). */
  skipLines: number[]
}

export interface BuiltLesson<V = unknown> {
  lines: CodeLine[]
  steps: GStep<V>[]
  stats: { label: string; value: string | number }[]
  legend: { color: string; label: string }[]
  frame: { width: number; height: number; center: [number, number, number] }
  verify: VerifySpec
}

export type InputField =
  | { id: string; kind: 'array'; label: string; min: number; max: number; sorted?: boolean; lo?: number; hi?: number }
  | { id: string; kind: 'number'; label: string; min: number; max: number }
  | { id: string; kind: 'text'; label: string; min: number; max: number; allow?: string }
  | { id: string; kind: 'ops'; label: string; allowed: string[]; help: string }

export type InputValues = Record<string, number[] | number | string>

export interface Concept {
  sections: { title: string; body: string[] }[]
  approaches?: { name: string; code: string[]; complexity: string; note: string }[]
}

export interface Question {
  level: 'Easy' | 'Medium' | 'Hard'
  kind: 'Conceptual' | 'Dry run' | 'Coding' | 'Pattern' | 'Debugging' | 'Interview'
  prompt: string
  hint: string
  answer: string
}

export interface SceneProps<V> {
  view: V
  prevView: V | null
  op: string
  duration: number
}

export interface LessonDef<V = any> {
  id: string
  title: string
  tagline: string
  inputs: InputField[]
  defaults: InputValues
  presets: { label: string; values: InputValues }[]
  build: (values: InputValues) => BuiltLesson<V>
  Scene: ComponentType<SceneProps<V>>
  /** Camera elevation in radians (default 0.5). Tall scenes like the stack use a lower angle. */
  elevation?: number
  concept: Concept
  complexity: { rows: [string, string, string][]; notes: string[] }
  practice: Question[]
}
