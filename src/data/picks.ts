// Deterministic daily challenge, mock test assembly and company practice sets.
import { lessons } from './lessons'
import { questions } from './questions'
import type { Difficulty, Question } from './types'

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h ^= h >>> 13
  return Math.imul(h, 1274126177) >>> 0
}
const seeded = <T extends { id: string }>(list: T[], seed: string) => [...list].sort((a, b) => hash(seed + a.id) - hash(seed + b.id))

/** One Easy, Medium and Hard question per date. A level does not repeat until its pool is used up. */
export function dailyQuestions(date: string): Question[] {
  const day = Math.floor(Date.parse(date) / 86400000)
  return (['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => {
    const pool = seeded(questions.filter((q) => q.difficulty === d), 'daily')
    return pool[day % pool.length]
  })
}

export interface TestType { id: string; name: string; minutes: number; levels: number[]; mix: Record<Difficulty, number>; blurb: string }
export const testTypes: TestType[] = [
  { id: 'quick', name: 'Quick test', minutes: 15, levels: [1, 2], mix: { Easy: 4, Medium: 2, Hard: 0 }, blurb: 'Fundamentals and aggregation.' },
  { id: 'intermediate', name: 'Intermediate assessment', minutes: 30, levels: [1, 2, 3], mix: { Easy: 2, Medium: 5, Hard: 1 }, blurb: 'Grouping, joins and subqueries.' },
  { id: 'advanced', name: 'Advanced assessment', minutes: 60, levels: [3, 4, 5], mix: { Easy: 0, Medium: 5, Hard: 5 }, blurb: 'Window functions, CTEs and database concepts.' },
]

const levelOf = new Map(lessons.map((l) => [l.id, l.level]))

export function buildTest(type: TestType, seed = String(Math.random())): Question[] {
  const used = new Set<string>()
  return (Object.entries(type.mix) as [Difficulty, number][]).flatMap(([d, count]) => {
    const pool = seeded(questions.filter((q) => q.difficulty === d && type.levels.includes(levelOf.get(q.topic)!)), seed)
    // Prefer a different topic for every question.
    const fresh = pool.filter((q) => !used.has(q.topic) && used.add(q.topic)).slice(0, count)
    return [...fresh, ...pool.filter((q) => !fresh.includes(q)).slice(0, count - fresh.length)]
  })
}

export interface Company { id: string; name: string; focus: string; topics: string[]; levels: Difficulty[] }
const basics = ['select', 'where', 'filtering', 'sorting', 'aggregates', 'groupby']
const core = ['inner-join', 'outer-join', 'subqueries', 'correlated', 'cross-self']
const windows = ['ranking', 'offset', 'window-agg', 'cte']
const theory = ['keys', 'constraints', 'normalization', 'indexes', 'transactions', 'views']
const E: Difficulty = 'Easy', M: Difficulty = 'Medium', H: Difficulty = 'Hard'

export const companies: Company[] = [
  { id: 'amazon', name: 'Amazon', focus: 'Multi-table joins, ranking and time-series reasoning.', topics: [...core, ...windows, 'groupby', 'advanced'], levels: [M, H] },
  { id: 'microsoft', name: 'Microsoft', focus: 'Query design, hierarchies, windows and indexing.', topics: [...windows, 'recursive', 'cross-self', 'indexes', 'transactions', 'correlated'], levels: [M, H] },
  { id: 'accenture', name: 'Accenture', focus: 'Fundamentals, filtering, grouping and simple joins.', topics: [...basics, 'basics', 'dml', 'inner-join', 'keys'], levels: [E, M] },
  { id: 'deloitte', name: 'Deloitte', focus: 'Reporting queries: aggregation, CASE and joins.', topics: ['groupby', 'case', 'inner-join', 'outer-join', 'window-agg', 'cte', 'dates', 'advanced'], levels: [E, M] },
  { id: 'tcs', name: 'TCS', focus: 'DDL, DML, keys, constraints and basic queries.', topics: [...basics, 'ddl', 'dml', 'keys', 'constraints', 'normalization'], levels: [E, M] },
  { id: 'infosys', name: 'Infosys', focus: 'SQL basics, joins, subqueries and DBMS concepts.', topics: [...basics, 'inner-join', 'subqueries', 'normalization', 'views', 'setops'], levels: [E, M] },
  { id: 'wipro', name: 'Wipro', focus: 'Fundamentals, functions and simple subqueries.', topics: [...basics, 'strings', 'dates', 'math', 'subqueries', 'types'], levels: [E, M] },
  { id: 'cognizant', name: 'Cognizant', focus: 'Joins, grouping, functions and data changes.', topics: ['groupby', 'nulls', 'strings', 'inner-join', 'outer-join', 'dml', 'setops', 'triggers'], levels: [E, M] },
  { id: 'capgemini', name: 'Capgemini', focus: 'Core queries plus database concept exercises.', topics: [...theory, 'where', 'aggregates', 'inner-join', 'ddl'], levels: [E, M] },
  { id: 'jpmorgan', name: 'JPMorgan', focus: 'Transactions, balances, running totals and ranking.', topics: ['transactions', 'window-agg', 'offset', 'ranking', 'correlated', 'injection', 'cte', 'constraints'], levels: [E, M, H] },
]

/** Up to six questions from each of the company's focus topics. */
export const companyQuestions = new Map(companies.map((c) => [c.id, c.topics.flatMap((t) => seeded(questions.filter((q) => q.topic === t && c.levels.includes(q.difficulty)), c.id).slice(0, 6))]))
