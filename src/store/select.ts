// Values derived from saved progress and the question bank.
import { lessons } from '../data/lessons'
import { questions } from '../data/questions'
import type { Difficulty } from '../data/types'
import { today, type Progress } from './progress'

export const difficulties: Difficulty[] = ['Easy', 'Medium', 'Hard']
export const TOPIC_GOAL = 5

export const byTopic = new Map(lessons.map((l) => [l.id, questions.filter((q) => q.topic === l.id)]))

export function topicStats(p: Progress, topic: string) {
  const list = byTopic.get(topic)!
  const states = list.map((q) => p.questions[q.id])
  const solved = states.filter((s) => s?.solvedAt).length
  let correct = states.reduce((n, s) => n + (s?.correct ?? 0), 0)
  let tries = states.reduce((n, s) => n + (s?.tries ?? 0), 0)
  // Mock test answers count towards weak-topic detection too.
  for (const t of p.tests) { correct += t.topics[topic]?.correct ?? 0; tries += t.topics[topic]?.total ?? 0 }
  return { solved, total: list.length, tries, accuracy: tries ? correct / tries : null, complete: solved >= Math.min(TOPIC_GOAL, list.length) }
}

export function summary(p: Progress) {
  const solved = questions.filter((q) => p.questions[q.id]?.solvedAt)
  const states = Object.values(p.questions)
  const tries = states.reduce((n, s) => n + s.tries, 0)
  const correct = states.reduce((n, s) => n + s.correct, 0)
  return {
    solved: solved.length,
    tries,
    accuracy: tries ? Math.round((correct / tries) * 100) : null,
    byDifficulty: difficulties.map((d) => ({ name: d, solved: solved.filter((q) => q.difficulty === d).length, total: questions.filter((q) => q.difficulty === d).length })),
    topicsComplete: lessons.filter((l) => topicStats(p, l.id).complete).length,
    weak: lessons
      .map((l) => ({ lesson: l, ...topicStats(p, l.id) }))
      .filter((t) => t.tries >= 2 && t.accuracy! < 0.6)
      .sort((a, b) => a.accuracy! - b.accuracy!),
  }
}

/** Consecutive days (ending today or yesterday) with at least one daily challenge solved. */
export function streak(p: Progress) {
  const day = new Date()
  day.setHours(12, 0, 0, 0)
  if (!p.daily[today(day)]?.length) day.setDate(day.getDate() - 1)
  let n = 0
  while (p.daily[today(day)]?.length) { n++; day.setDate(day.getDate() - 1) }
  return n
}
