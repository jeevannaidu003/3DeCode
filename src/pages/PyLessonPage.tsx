import { useEffect, useRef, useState } from 'react'
import type { InputValues, BuiltLesson } from '../lessons/types'
import type { PyLesson, PyView } from '../lessons/pyLesson'
import { buildPy, programFor } from '../lessons/pyBuild'
import { runLiveTrace } from '../engines/python/liveTrace'
import { LessonInputBar } from '../components/lessons/LessonInputBar'
import { PyRailScene } from '../components/visualization/scenes/PyRailScene'
import { PyChainScene, PyFramesScene, PyPtreeScene, PyTrieScene, PyGraphScene, PyQueueScene, PyStackScene } from '../components/visualization/scenes/PyStructScenes'
import { PyBarScene, PyBitScene, PyHashScene, PyTreeScene } from '../components/visualization/scenes/PyMoreScenes'
import { LessonWorkbench } from './GenericLessonPage'

type Status = { kind: 'loading' } | { kind: 'ready'; version: string; pre?: boolean } | { kind: 'error'; message: string }

function VerifyNote({ status, trunc }: { status: Status; trunc: boolean }) {
  return (
    <div className="h-full overflow-auto scroll-thin p-3 text-sm space-y-3">
      <p className="text-xs text-zinc-400 leading-relaxed">
        This lesson is not a hand-written animation. The Python on the left was executed for real (by CPython, or by Pyodide, which is CPython compiled to WebAssembly, in your browser), and every step you see is a line Python actually ran, with the variable values Python actually had.
      </p>
      <div className="rounded-md border border-line bg-lab-800 p-3 font-mono text-xs space-y-1">
        {status.kind === 'ready' && <div className="text-accent-green">{status.pre ? `Recorded from real CPython ${status.version} when this lab was built. Your own inputs run live in the browser.` : `Recorded from CPython ${status.version} in this browser.`}</div>}
        {status.kind === 'loading' && <div className="text-zinc-400">Running Python...</div>}
        {status.kind === 'error' && <div className="text-accent-red">{status.message}</div>}
        {trunc && <div className="text-accent-amber">The run was long, so the recording stops after 1,200 steps. Use a shorter input to see the whole run.</div>}
      </div>
    </div>
  )
}

export const PY_SCENES = { rail: PyRailScene, tree: PyTreeScene, bars: PyBarScene, hash: PyHashScene, bits: PyBitScene, chain: PyChainScene, stack: PyStackScene, queue: PyQueueScene, graph: PyGraphScene, frames: PyFramesScene, ptree: PyPtreeScene, trie: PyTrieScene }

export function PyLessonPage({ lesson }: { lesson: PyLesson }) {
  const [values, setValues] = useState<InputValues>(lesson.defaults)
  const [built, setBuilt] = useState<BuiltLesson<PyView> | null>(null)
  const [status, setStatus] = useState<Status>({ kind: 'loading' })
  const [trunc, setTrunc] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const seq = useRef(0)

  useEffect(() => {
    const mine = ++seq.current
    setStatus({ kind: 'loading' })
    runLiveTrace(programFor(lesson, values))
      .then((raw) => {
        if (mine !== seq.current) return
        if (raw.err && raw.steps.length === 0) throw new Error(raw.err)
        const b = buildPy(lesson, values, raw)
        setBuilt(b)
        setTrunc(raw.trunc)
        setStatus(raw.err ? { kind: 'error', message: `Python raised ${raw.err}. The steps up to the error are shown.` } : { kind: 'ready', version: raw.version, pre: raw.pre })
      })
      .catch((e: unknown) => {
        if (mine !== seq.current) return
        setStatus({ kind: 'error', message: `${e instanceof Error ? e.message : String(e)} Your own inputs need the Python runtime to download. Choose one of the presets, which were recorded from real Python, or try again online.` })
      })
  }, [lesson, values, attempt])

  const bar = <LessonInputBar key={lesson.id} def={lesson} values={values} onApply={setValues} />

  if (!built) {
    return (
      <div className="lab-page min-h-full lg:h-full flex flex-col bg-lab-950">
        <div className="p-6 max-w-xl mx-auto text-sm text-zinc-300">
          <h1 className="text-lg text-zinc-100">{lesson.title}</h1>
          {status.kind === 'error' ? (
            <>
              <p className="mt-3 text-accent-red" role="alert">
                {status.message}
              </p>
              <p className="mt-2 text-zinc-400">This lesson runs real Python in your browser, so it needs to download the Python runtime (about 10 MB) once. Check your connection and try again.</p>
              <button onClick={() => setAttempt((a) => a + 1)} className="mt-3 h-9 px-4 rounded-md bg-accent-cyan text-brand-on text-sm font-medium">
                Try again
              </button>
              <a href="#" className="ml-4 text-brand">
                Back to dashboard
              </a>
            </>
          ) : (
            <p className="mt-3 text-zinc-400">Starting real Python in your browser. The first lesson downloads the runtime (about 10 MB); after that it is instant.</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <LessonWorkbench
      lessonId={lesson.id}
      title={lesson.title}
      tagline={lesson.tagline}
      built={built}
      Scene={{ rail: PyRailScene, tree: PyTreeScene, bars: PyBarScene, hash: PyHashScene, bits: PyBitScene, chain: PyChainScene, stack: PyStackScene, queue: PyQueueScene, graph: PyGraphScene, frames: PyFramesScene, ptree: PyPtreeScene, trie: PyTrieScene }[lesson.scene ?? 'rail']}
      elevation={lesson.elevation ?? 0.62}
      concept={lesson.concept}
      complexity={lesson.complexity}
      practice={lesson.practice}
      inputBar={bar}
      verifyPanel={<VerifyNote status={status} trunc={trunc} />}
      overlay={
        status.kind === 'loading' ? (
          <div className="absolute right-3 bottom-3 rounded-md bg-lab-900/85 border border-line px-3 py-1.5 text-xs text-zinc-200">Running in real Python...</div>
        ) : status.kind === 'error' ? (
          <div className="absolute right-3 bottom-3 max-w-[60%] rounded-md bg-lab-900/85 border border-accent-red/40 px-3 py-1.5 text-xs text-accent-red" role="alert">
            {status.message}
          </div>
        ) : null
      }
    />
  )
}
