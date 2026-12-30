import { useSyncExternalStore } from 'react'

export interface QuestionState { tries: number; correct: number; solvedAt?: string; revealed?: boolean; draft?: string }
export interface TopicScore { correct: number; total: number }
export interface TestRecord { at: string; type: string; score: number; total: number; minutes: number; topics: Record<string, TopicScore> }
export interface ActiveTest { type: string; ids: string[]; answers: Record<string, string>; current: number; endsAt: number; startedAt: number }
export interface Progress {
  questions: Record<string, QuestionState>
  lessonsRead: string[]
  /** date -> daily challenge question ids solved that day */
  daily: Record<string, string[]>
  /** date -> graded submissions that day */
  activity: Record<string, number>
  tests: TestRecord[]
  active?: ActiveTest
  theme?: 'light' | 'dark'
}

const KEY = 'sql-mastery:v1'
const empty: Progress = { questions: {}, lessonsRead: [], daily: {}, activity: {}, tests: [] }

function load(): Progress {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return empty
  }
}

let state = load()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
// Keep several open tabs from overwriting each other.
window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); emit() } })

export function update(change: (p: Progress) => Progress) {
  state = change(state)
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked: keep in memory */ }
  emit()
}

export function useProgress() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
}

/** Local calendar date as YYYY-MM-DD. */
export function today(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function patchQuestion(id: string, patch: Partial<QuestionState>) {
  update((p) => ({ ...p, questions: { ...p.questions, [id]: { ...(p.questions[id] ?? { tries: 0, correct: 0 }), ...patch } } }))
}

export function recordSubmission(id: string, passed: boolean, dailyIds: string[]) {
  const day = today()
  update((p) => {
    const q = p.questions[id] ?? { tries: 0, correct: 0 }
    const done = p.daily[day] ?? []
    return {
      ...p,
      questions: { ...p.questions, [id]: { ...q, tries: q.tries + 1, correct: q.correct + (passed ? 1 : 0), solvedAt: q.solvedAt ?? (passed ? day : undefined) } },
      activity: { ...p.activity, [day]: (p.activity[day] ?? 0) + 1 },
      daily: passed && dailyIds.includes(id) && !done.includes(id) ? { ...p.daily, [day]: [...done, id] } : p.daily,
    }
  })
}

export function exportProgress() {
  return JSON.stringify(state, null, 2)
}

export function importProgress(json: string) {
  const data = JSON.parse(json)
  if (!data || typeof data !== 'object' || typeof data.questions !== 'object') throw new Error('This is not a SQL Mastery backup file.')
  update(() => ({ ...empty, ...data }))
}

export function resetProgress() {
  update((p) => ({ ...empty, theme: p.theme }))
}
