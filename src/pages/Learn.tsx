import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { lessonById, lessons, levelNames } from '../data/lessons'
import type { Example } from '../data/lessons/types'
import type { ExecResult } from '../engine/core'
import type { SchemaInfo } from '../engine/protocol'
import { call } from '../engine/client'
import { update, useProgress } from '../store/progress'
import { byTopic, topicStats } from '../store/select'
import Schema from '../components/Schema'
import { DataTable, ProgressBar, QuestionList, Rich } from '../components/ui'

export function Roadmap() {
  const progress = useProgress()
  return (
    <div className="space-y-6">
      <h1>Learning roadmap</h1>
      {levelNames.map((name, i) => (
        <section key={name}>
          <h2 className="mb-2">Level {i + 1} · {name}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {lessons.filter((l) => l.level === i + 1).map((l) => {
              const t = topicStats(progress, l.id)
              return (
                <Link key={l.id} to={`/learn/${l.id}`} className="card hover:border-accent">
                  <p className="flex items-start justify-between gap-2 text-sm font-semibold">
                    {l.title}
                    {t.complete ? <span className="text-ok" title="Completed">✓</span> : progress.lessonsRead.includes(l.id) && <span className="text-xs font-normal text-muted">read</span>}
                  </p>
                  <p className="my-2 text-xs text-muted">{l.summary}</p>
                  <ProgressBar value={t.solved} max={t.total} label={`${l.title} progress`} />
                  <p className="mt-1 text-xs text-muted">{t.solved}/{t.total} solved</p>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function ExampleBlock({ example }: { example: Example }) {
  const [run, setRun] = useState<ExecResult>()
  useEffect(() => {
    let live = true
    setRun(undefined)
    call<'example'>({ type: 'example', dataset: example.dataset, sql: example.sql }).then((r) => live && setRun(r), () => undefined)
    return () => { live = false }
  }, [example])
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{example.title}</p>
      <pre className="code"><code>{example.sql}</code></pre>
      {run?.results.map((r, i) => <DataTable key={i} data={r} caption="Output" />)}
      {run?.error && <p className="font-mono text-sm text-bad">Error: {run.error}</p>}
    </div>
  )
}

export function LessonPage() {
  const id = useParams().id ?? ''
  const lesson = lessonById.get(id)
  const progress = useProgress()
  const [tables, setTables] = useState<SchemaInfo>()

  useEffect(() => {
    let live = true
    setTables(undefined)
    if (!lesson) return
    // Show the sample tables the examples read from.
    Promise.all([...new Set(lesson.examples.map((x) => x.dataset))].map((dataset) => call<'schema'>({ type: 'schema', dataset }))).then((all) => {
      const sqlText = lesson.examples.map((x) => x.sql).join(' ')
      const used = all.flatMap((s) => s.tables).filter((t) => new RegExp(`\\b${t.name}\\b`).test(sqlText))
      if (live) setTables({ tables: used, others: [] })
    })
    return () => { live = false }
  }, [lesson])

  if (!lesson) return <p>Topic not found. <Link className="text-accent underline" to="/learn">Back to the roadmap</Link></p>
  const index = lessons.indexOf(lesson)
  const read = progress.lessonsRead.includes(lesson.id)

  return (
    <article className="max-w-4xl space-y-4">
      <p className="text-sm text-muted">Level {lesson.level} · {levelNames[lesson.level - 1]}</p>
      <h1>{lesson.title}</h1>
      <section className="card space-y-3 leading-relaxed">
        {lesson.explanation.map((p, i) => <p key={i}><Rich text={p} /></p>)}
      </section>
      <section className="card space-y-2"><h2>Syntax</h2><pre className="code"><code>{lesson.syntax}</code></pre></section>
      {tables && tables.tables.length > 0 && <section className="card space-y-2"><h2>Sample tables</h2><Schema schema={tables} /></section>}
      <section className="card space-y-4">
        <h2>Examples and their output</h2>
        {lesson.examples.map((x) => <ExampleBlock key={lesson.id + x.title} example={x} />)}
        <p className="text-sm text-muted">Try your own variations in the <Link className="text-accent underline" to="/playground">playground</Link>.</p>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card"><h2 className="mb-2">Common mistakes</h2><ul className="list-disc space-y-1 pl-5 text-sm">{lesson.mistakes.map((m) => <li key={m}><Rich text={m} /></li>)}</ul></section>
        <section className="card"><h2 className="mb-2">Interview tips</h2><ul className="list-disc space-y-1 pl-5 text-sm">{lesson.tips.map((m) => <li key={m}><Rich text={m} /></li>)}</ul></section>
      </div>
      <section className="space-y-2">
        <h2>Practice questions</h2>
        <QuestionList list={byTopic.get(lesson.id)!} />
      </section>
      <div className="flex flex-wrap gap-2">
        {index > 0 && <Link className="btn" to={`/learn/${lessons[index - 1].id}`}>← Previous topic</Link>}
        <button className="btn" onClick={() => update((p) => ({ ...p, lessonsRead: read ? p.lessonsRead.filter((x) => x !== lesson.id) : [...p.lessonsRead, lesson.id] }))}>{read ? '✓ Marked as read' : 'Mark as read'}</button>
        {index < lessons.length - 1 && <Link className="btn" to={`/learn/${lessons[index + 1].id}`}>Next topic →</Link>}
      </div>
    </article>
  )
}
