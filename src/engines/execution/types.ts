/**
 * Generic execution-trace types.
 *
 * An algorithm module produces a `Trace<S, V>`: an ordered list of `TraceStep`s.
 * Every consumer (code panel, variables panel, 3D scene, explanation text)
 * reads ONLY from the current step. Nothing else drives the visualization.
 *
 *   S = the data-structure state (e.g. number[] for arrays)
 *   V = the variable bag shown in the variables panel
 */

export type Primitive = number | boolean | string | null | undefined

/** The kind of operation a step performs. Renderers switch on this. */
export type OpKind =
  | 'init'
  | 'pass-start'
  | 'compare'
  | 'swap'
  | 'no-swap'
  | 'pass-end'
  | 'early-exit'
  | 'done'

export interface TraceStep<S, V extends Record<string, Primitive>> {
  /** 1-based line number in the displayed Python source. */
  line: number
  op: OpKind
  /** Snapshot of the data structure AFTER this step executed. */
  state: S
  /** Snapshot of the variables AFTER this step executed. */
  vars: V
  /** Short human explanation of what this step does. */
  explain: string
  /** Indices the renderer should treat as "active" (e.g. compared pair). */
  focus: number[]
  /** For swap steps: the two indices exchanged. */
  swap?: [number, number]
  /** Number of elements at the right end that are final (sorted). */
  sortedFrom: number
}

export interface TraceStats {
  comparisons: number
  swaps: number
  passes: number
}

export interface Trace<S, V extends Record<string, Primitive>> {
  steps: TraceStep<S, V>[]
  stats: TraceStats
}

export interface CodeLine {
  n: number
  text: string
}
