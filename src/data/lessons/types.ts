export interface Example { title: string; sql: string; dataset: string }
export interface Lesson {
  id: string
  level: number
  title: string
  summary: string
  explanation: string[]
  syntax: string
  examples: Example[]
  mistakes: string[]
  tips: string[]
}
const e = (title: string, sql: string, dataset = 'company'): Example => ({ title, sql, dataset })
export { e }
export function lesson(level: number, id: string, title: string, summary: string, explanation: string[], syntax: string, examples: Example[], mistakes: string[], tips: string[]): Lesson {
  return { level, id, title, summary, explanation, syntax, examples, mistakes, tips }
}
