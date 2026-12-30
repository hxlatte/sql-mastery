// Pure SQL execution and judging logic, shared by the browser worker and the verification script.
import type { Database, SqlJsStatic, SqlValue } from 'sql.js'
import type { Question } from '../data/types'
import { datasets } from '../data/datasets'

export interface ResultSet { columns: string[]; rows: SqlValue[][]; truncated?: boolean }
export interface ExecResult { results: ResultSet[]; changes: number; error?: string; ms: number; state?: ResultSet }
export interface CaseResult { name: string; passed: boolean; message: string; expected?: ResultSet; actual?: ResultSet }
export interface JudgeResult { passed: boolean; cases: CaseResult[] }

export const CASE_NAMES = ['Sample data', 'Hidden: extra rows', 'Hidden: changed values']
const ROW_LIMIT = 500

export function createDb(SQL: SqlJsStatic, datasetId: string, variant?: number, setup?: string): Database {
  const db = new SQL.Database()
  const set = datasets[datasetId]
  db.exec(set.sql)
  if (variant !== undefined) db.exec(set.variants[variant])
  if (setup) db.exec(setup)
  db.exec('PRAGMA foreign_keys = ON')
  return db
}

/** Runs every statement in `sql`, stopping at the first error. */
export function execute(db: Database, sql: string, limit = ROW_LIMIT): ExecResult {
  const start = Date.now()
  const results: ResultSet[] = []
  let changes = 0
  try {
    for (const stmt of db.iterateStatements(sql)) {
      const columns = stmt.getColumnNames()
      const rows: SqlValue[][] = []
      let truncated = false
      while (stmt.step()) {
        if (rows.length >= limit) { truncated = true; break }
        rows.push(stmt.get())
      }
      if (columns.length) results.push({ columns, rows, truncated })
      else if (/^\s*(insert|update|delete|replace|with)\b/i.test(stripComments(stmt.getSQL()))) changes += db.getRowsModified()
    }
  } catch (e) {
    return { results, changes, error: e instanceof Error ? e.message : String(e), ms: Date.now() - start }
  }
  return { results, changes, ms: Date.now() - start }
}

const stripComments = (s: string) => s.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ')

/** True when the statement's outermost query has an ORDER BY, so row order is part of the answer. */
export function isOrdered(sql: string): boolean {
  let s = stripComments(sql).replace(/'(?:[^']|'')*'/g, "''")
  let prev = ''
  while (prev !== s) { prev = s; s = s.replace(/\([^()]*\)/g, ' ') }
  return /\border\s+by\b/i.test(s)
}

const norm = (v: SqlValue) => {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number') return `n:${Math.round(v * 1e6) / 1e6}`
  return `s:${String(v)}`
}

export function compare(expected: ResultSet, actual: ResultSet, ordered: boolean): string | null {
  if (expected.columns.length !== actual.columns.length)
    return `Expected ${expected.columns.length} column(s), got ${actual.columns.length}.`
  if (expected.rows.length !== actual.rows.length)
    return `Expected ${expected.rows.length} row(s), got ${actual.rows.length}.`
  const a = expected.rows.map((r) => JSON.stringify(r.map(norm)))
  const b = actual.rows.map((r) => JSON.stringify(r.map(norm)))
  if (!ordered) { a.sort(); b.sort() }
  const at = a.findIndex((row, i) => row !== b[i])
  if (at === -1) return null
  return ordered && [...a].sort().join() === [...b].sort().join()
    ? 'Correct rows, but in the wrong order.'
    : 'Row values differ from the expected output.'
}

interface Outcome { output: ResultSet; error?: string }

/** Applies `sql` to a fresh database and returns what the question grades. */
function outcome(SQL: SqlJsStatic, question: Question, sql: string, variant?: number): Outcome {
  const db = createDb(SQL, question.dataset, variant, question.setup)
  try {
    const run = execute(db, sql, 5000)
    const empty = { columns: [], rows: [] }
    if (run.error) return { output: empty, error: run.error }
    if (!question.check) {
      const last = run.results.at(-1)
      return last ? { output: last } : { output: empty, error: 'Your SQL did not return a result set. Write a SELECT query.' }
    }
    // Uncommitted work is discarded, as it would be when a connection closes.
    try { db.exec('ROLLBACK') } catch { /* no open transaction */ }
    for (const probe of question.probe ?? []) {
      try { db.exec(probe) } catch { /* constraint and trigger rejections are expected */ }
    }
    const checked = execute(db, question.check, 5000)
    if (checked.error) return { output: empty, error: `The expected change was not found (${checked.error}).` }
    return { output: checked.results.at(-1) ?? empty }
  } finally {
    db.close()
  }
}

/** The graded output of the reference solution on the sample data. */
export function expectedOutput(SQL: SqlJsStatic, question: Question, variant?: number): ResultSet {
  const out = outcome(SQL, question, question.solution, variant)
  if (out.error) throw new Error(`${question.id}: ${out.error}`)
  return out.output
}

export function judge(SQL: SqlJsStatic, question: Question, sql: string): JudgeResult {
  const ordered = !question.check && isOrdered(question.solution)
  const code = stripComments(sql).replace(/'(?:[^']|'')*'/g, "''")
  const missing = question.mustUse?.filter((word) => !new RegExp(`\\b${word}\\b`, 'i').test(code))
  const cases = [undefined, 0, 1].map((variant, i): CaseResult => {
    const name = CASE_NAMES[i]
    const expected = expectedOutput(SQL, question, variant)
    const actual = outcome(SQL, question, sql, variant)
    if (actual.error) return { name, passed: false, message: actual.error }
    if (missing?.length) return { name, passed: false, message: `This exercise requires: ${missing.join(', ')}.` }
    const diff = compare(expected, actual.output, ordered)
    // Only the sample-data case reveals rows; hidden cases report the mismatch only.
    return { name, passed: !diff, message: diff ?? 'Passed', ...(i === 0 && diff ? { expected, actual: actual.output } : {}) }
  })
  return { passed: cases.every((c) => c.passed), cases }
}
