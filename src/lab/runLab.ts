import { loadPyodideOnce } from '../engines/python/pyodideRunner'
import ANALYSIS from './analysis.py.txt?raw'
import { LAB_TRACER, labDriver, type LabAnalysis, type LabTrace } from './labCore'

export interface LabRun {
  raw: LabTrace
  analysis: LabAnalysis
}

/** Runs the learner's code for real (Pyodide) and analyses its structure. */
export async function runLab(code: string): Promise<LabRun> {
  const py = await loadPyodideOnce()
  py.globals.set('LAB_USER', code)
  const analysis = JSON.parse(py.runPython(ANALYSIS) as string) as LabAnalysis
  if (analysis.syntax) {
    return { raw: { steps: [], out: null, trunc: false, err: `SyntaxError: ${analysis.syntax}`, version: '' }, analysis }
  }
  py.globals.set('LAB_SRC', JSON.stringify(''))
  py.globals.set('LAB_SETUP', JSON.stringify(''))
  py.globals.set('LAB_DRIVER', JSON.stringify(labDriver(code)))
  const raw = JSON.parse(py.runPython(LAB_TRACER) as string) as LabTrace
  return { raw, analysis }
}
