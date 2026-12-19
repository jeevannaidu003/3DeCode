import type { Concept, LessonDef, Question } from '../lessons/types'
import type { PyLesson } from '../lessons/pyLesson'
import { binarySearchLesson } from '../lessons/binarySearch'
import { stackPeekLesson, stackPopLesson, stackPushLesson } from '../lessons/stack'
import { queueLesson } from '../lessons/queue'
import { reverseLesson } from '../lessons/linkedListReversal'
import { PY_LESSONS } from '../lessons/py'
import { ARRAY_LESSONS } from '../lessons/arrays'
import { BUBBLE_ID, BUBBLE_TAGLINE, bubbleConcept, bubblePractice } from '../lessons/bubbleSort'

export interface LiveLesson {
  id: string
  title: string
  tagline: string
  concept: Concept
  practice: Question[]
  /** 'bubble' is the original bespoke lab; everything else runs on the generic LessonDef framework. */
  kind: 'bubble' | 'generic' | 'py'
  def?: LessonDef
  py?: PyLesson
}

const fromDef = (def: LessonDef): LiveLesson => ({ id: def.id, title: def.title, tagline: def.tagline, concept: def.concept, practice: def.practice, kind: 'generic', def })

const fromPy = (py: PyLesson): LiveLesson => ({ id: py.id, title: py.title, tagline: py.tagline, concept: py.concept, practice: py.practice, kind: 'py', py })

/** The ONLY place a lesson becomes "live". Adding an entry here flips its registry status. */
export const LIVE_LESSONS: LiveLesson[] = [
  { id: BUBBLE_ID, title: 'Bubble Sort', tagline: BUBBLE_TAGLINE, concept: bubbleConcept, practice: bubblePractice, kind: 'bubble' },
  fromDef(binarySearchLesson),
  fromDef(stackPushLesson),
  fromDef(stackPopLesson),
  fromDef(stackPeekLesson),
  fromDef(queueLesson),
  fromDef(reverseLesson),
  ...ARRAY_LESSONS.map(fromDef),
  ...PY_LESSONS.map(fromPy),
]
