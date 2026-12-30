import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ResultSet } from '../engine/core'
import type { Difficulty, Question } from '../data/types'
import { lessonById } from '../data/lessons'
import { useProgress } from '../store/progress'

/** Renders **bold** and `code` spans. */
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith('`')) return <code key={i} className="inline">{part.slice(1, -1)}</code>
    if (part.startsWith('**')) return <strong key={i}><Rich text={part.slice(2, -2)} /></strong>
    return <Fragment key={i}>{part}</Fragment>
  })}</>
}

export function DataTable({ data, caption }: { data: ResultSet; caption?: string }) {
  return (
    <figure className="min-w-0">
      {caption && <figcaption className="mb-1 text-xs font-semibold text-muted">{caption}</figcaption>}
      <div className="max-h-72 overflow-auto rounded-lg border border-line bg-card">
        <table className="data">
          <thead><tr>{data.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>
            {data.rows.map((row, i) => (
              <tr key={i}>{row.map((v, j) => <td key={j}>{v === null ? <span className="italic text-muted">NULL</span> : String(v)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-muted">{data.rows.length} row{data.rows.length === 1 ? '' : 's'}{data.truncated ? ' shown (result truncated)' : ''}</p>
    </figure>
  )
}

export function Badge({ difficulty }: { difficulty: Difficulty }) {
  const tone = { Easy: 'text-ok', Medium: 'text-warn', Hard: 'text-bad' }[difficulty]
  return <span className={`shrink-0 rounded-full border border-line px-2 py-0.5 text-xs font-medium ${tone}`}>{difficulty}</span>
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemax={max} className="h-2 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-accent" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="card">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function QuestionList({ list }: { list: Question[] }) {
  const progress = useProgress()
  if (!list.length) return <p className="card text-sm text-muted">No questions match these filters.</p>
  return (
    <ul className="card divide-y divide-line !p-0">
      {list.map((q) => {
        const s = progress.questions[q.id]
        const mark = s?.solvedAt ? { icon: '✓', label: 'Solved', tone: 'text-ok' } : s?.tries ? { icon: '•', label: 'Attempted', tone: 'text-warn' } : { icon: '○', label: 'Not attempted', tone: 'text-muted' }
        return (
          <li key={q.id}>
            <Link to={`/question/${q.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-soft">
              <span className={`w-4 text-center font-bold ${mark.tone}`} title={mark.label} aria-label={mark.label}>{mark.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{q.title}</span>
                <span className="block truncate text-xs text-muted">{lessonById.get(q.topic)!.title}</span>
              </span>
              <Badge difficulty={q.difficulty} />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
