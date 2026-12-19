import type { Concept, InputField, InputValues, Question } from './types'
import type { Snap, RawTrace } from '../engines/python/liveTrace'

export type Tone = 'info' | 'active' | 'good' | 'bad' | 'muted'
export type Loc = Record<string, Snap>

export interface RowSpec {
  /** Name of the Python variable (list or str) drawn as a row of cells. */
  name: string
  label?: string
  /** Keep showing the last value when the current frame does not have the variable. Default true. */
  carry?: boolean
  /** The variable is an int: drawn as one cell holding its value (used by the bit scene). */
  int?: boolean
}
export type SceneKind = 'rail' | 'tree' | 'bars' | 'hash' | 'bits' | 'chain' | 'stack' | 'queue' | 'graph' | 'frames' | 'ptree' | 'trie'
export interface PointerSpec {
  name: string
  /** Index into `rows` of the row the pointer points at. Default 0. */
  row?: number
  color?: string
  /** Display name when it differs from the variable, e.g. 'right + 1'. */
  label?: string
  /** Constant added to the variable to get the cell index. */
  offset?: number
  /** Another int variable added to this one, e.g. start + j. */
  plus?: string
}

/** A lesson whose 3D trace is recorded from a real Python run, not simulated. */
export interface PyLesson {
  id: string
  title: string
  tagline: string
  inputs: InputField[]
  defaults: InputValues
  presets: { label: string; values: InputValues }[]
  /** Python source shown to the learner and executed. Line numbers are 1-based. */
  source: string[]
  /** Runs under tracing. Input ids are UPPERCASE globals (arr -> ARR). Must assign OUT. */
  driver: string
  /** Independent reference (no tracing), assigns OUT; tests compare it with the traced result. */
  ref?: string
  /** Alternative to ref when several answers are valid: Python that reads OUT and the inputs and assigns OK (bool). */
  check?: string
  /** Which 3D scene replays the run. Default 'rail'. 'tree' reads row 0 as a binary tree in heap order (children of i are 2i+1, 2i+2). */
  scene?: SceneKind
  /** For the 'frames' scene: parameter names shown in each call-stack frame label, e.g. ['n']. */
  frameArgs?: string[]
  rows: RowSpec[]
  pointers: PointerSpec[]
  /** Cells between two int variables (inclusive) are tinted. */
  window?: { from: string; to: string; row?: number; exclusive?: boolean }
  /** Extra per-step cell marks, e.g. the sorted prefix. */
  marks?: (loc: Loc) => { row: number; index: number; tone: Tone }[]
  /** Line number -> explanation template. {name} and {name[expr]} are filled from the live values. */
  explain: Record<number, string>
  stats?: (out: Snap, values: InputValues) => { label: string; value: string | number }[]
  legend?: { color: string; label: string }[]
  elevation?: number
  concept: Concept
  complexity: { rows: [string, string, string][]; notes: string[] }
  practice: Question[]
}

export interface PyView {
  rows: { name: string; cells: (string | number | null)[]; tones: Record<number, Tone> }[]
  ptrs: { row: number; index: number; label: string; color: string }[]
  win: { row: number; from: number; to: number } | null
  /** Call stack, bottom first: one label per active Python call (the 'frames' scene). */
  frames?: string[]
}

export type { RawTrace }
