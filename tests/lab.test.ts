import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LAB_TRACER, buildLabLesson, fmtSpace, fmtTime, labDriver, type LabAnalysis, type LabTrace } from '../src/lab/labCore'
import { EXAMPLES } from '../src/lab/examples'
import { buildPy } from '../src/lessons/pyBuild'

const ANALYSIS = readFileSync('src/lab/analysis.py.txt', 'utf8')

function runLocal(code: string): { raw: LabTrace; analysis: LabAnalysis } {
  const prog = (body: string) => `import json\nLAB_USER = json.loads(${JSON.stringify(JSON.stringify(code))})\n${body}`
  const analysis = JSON.parse(execFileSync('python3', ['-I', '-c', prog(ANALYSIS + '\nprint(json.dumps(_result))')], { encoding: 'utf8' }))
  const tracer = `import json\nLAB_SRC = ${JSON.stringify(JSON.stringify(''))}\nLAB_SETUP = ${JSON.stringify(JSON.stringify(''))}\nLAB_DRIVER = ${JSON.stringify(JSON.stringify(labDriver(code)))}\n${LAB_TRACER}\nprint(_RESULT)`
  const raw = JSON.parse(execFileSync('python3', ['-I', '-c', tracer], { encoding: 'utf8', maxBuffer: 1 << 26 }))
  return { raw, analysis }
}

const EXPECT: Record<string, { time: string; space: string; out: RegExp }> = {
  'Bubble sort': { time: 'O(n^2)', space: 'O(1)', out: /sorted: \[1, 2, 3, 5, 8, 9\]/ },
  'Binary search': { time: 'O(log n)', space: 'O(1)', out: /index of 23: 5/ },
  'Fibonacci (recursion)': { time: 'O(2^n)', space: 'O(n)', out: /fib\(5\) = 5/ },
  'Two sum (dictionary)': { time: 'O(n)', space: 'O(n)', out: /\[0, 1\]/ },
  'Running total': { time: 'O(n)', space: 'O(n)', out: /\[3, 4, 8, 9, 14, 23\]/ },
  'Stack: balanced brackets': { time: 'O(n)', space: 'O(n)', out: /balanced/ },
}

describe('Lab: code typed by the learner', () => {
  for (const ex of EXAMPLES) {
    it(`${ex.title}: runs, is analysed and builds a 3D replay`, () => {
      const { raw, analysis } = runLocal(ex.code)
      const want = EXPECT[ex.title]
      expect(raw.err).toBeNull()
      expect(raw.trunc).toBe(false)
      expect(raw.stdout).toMatch(want.out)
      expect(fmtTime(analysis)).toBe(want.time)
      expect(fmtSpace(analysis)).toBe(want.space)
      const lesson = buildLabLesson(ex.code, raw, analysis)
      const built = buildPy(lesson, {}, raw)
      expect(built.steps.length).toBeGreaterThan(3)
      expect(built.steps[0].view.rows.length).toBeGreaterThan(0)
      for (const s of raw.steps) expect(lesson.explain[s.line]).toBeTruthy()
    })
  }

  it('shows a program without lists, and reports an error with its line', () => {
    const a = runLocal('x = 1\ny = x + 1\nprint(y)\n')
    const built = buildPy(buildLabLesson('x = 1\ny = x + 1\nprint(y)\n', a.raw, a.analysis), {}, a.raw)
    expect(built.steps[0].view.rows[0].name).toBe('current line')
    expect(a.raw.stdout).toBe('2\n')
    const bad = runLocal('a = [1, 2]\nprint(a[5])\n')
    expect(bad.raw.err).toMatch(/IndexError/)
    expect(bad.raw.steps.length).toBeGreaterThan(0)
  })

  it('reports a syntax error from the analysis', () => {
    expect(runLocal('for x in\n').analysis.syntax).toBeTruthy()
  })

  it('stops an infinite loop at the step limit', () => {
    const r = runLocal('i = 0\nwhile True:\n    i += 1\n')
    expect(r.raw.trunc).toBe(true)
  })
})
