import type { Question } from '../data/types'
import type { ExecResult, JudgeResult, ResultSet } from './core'

export interface TableInfo { name: string; kind: string; columns: { name: string; type: string; pk: boolean }[]; sample: ResultSet }
export interface SchemaInfo { tables: TableInfo[]; others: { kind: string; name: string }[] }

export interface Replies {
  play: ExecResult
  playSchema: SchemaInfo
  reset: boolean
  schema: SchemaInfo
  example: ExecResult
  run: ExecResult
  expected: ResultSet
  judge: JudgeResult
}

export type Request =
  | { type: 'play'; dataset: string; sql: string }
  | { type: 'playSchema'; dataset: string }
  | { type: 'reset'; dataset: string }
  | { type: 'schema'; dataset: string; setup?: string }
  | { type: 'example'; dataset: string; sql: string }
  | { type: 'run'; question: Question; sql: string }
  | { type: 'expected'; question: Question }
  | { type: 'judge'; question: Question; sql: string }
