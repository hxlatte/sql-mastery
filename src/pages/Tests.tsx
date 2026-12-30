import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { buildTest, testTypes } from '../data/picks'
import { questionById } from '../data/questions'
import { lessonById } from '../data/lessons'
import type { Question } from '../data/types'
import type { ExecResult, JudgeResult } from '../engine/core'
import type { SchemaInfo } from '../engine/protocol'
import { call } from '../engine/client'
import { today, update, useProgress, type ActiveTest, type TestRecord } from '../store/progress'
import SqlEditor from '../components/SqlEditor'
import RunOutput from '../components/RunOutput'
import { Badge, ProgressBar, Rich, Stat } from '../components/ui'
import { Problem } from './QuestionPage'

interface Report { record: TestRecord; items: { question: Question; sql: string; verdict?: JudgeResult; error?: string }[] }
/** Kept outside the component so the report survives navigating away and back. */
let lastReport: Report | undefined
let grading: Promise<Report> | undefined

async function grade(test: ActiveTest): Promise<Report> {
  const items: Report['items'] = []
  for (const id of test.ids) {
    const question = questionById.get(id)
    if (!question) continue
    const sql = test.answers[id] ?? ''
    if (!sql.trim()) { items.push({ question, sql }); continue }
    try { items.push({ question, sql, verdict: await call<'judge'>({ type: 'judge', question, sql }) }) }
    catch (e) { items.push({ question, sql, error: (e as Error).message }) }
  }
  const topics: TestRecord['topics'] = {}
  for (const item of items) {
    const t = (topics[item.question.topic] ??= { correct: 0, total: 0 })
    t.total++
    if (item.verdict?.passed) t.correct++
  }
  const record: TestRecord = {
    at: new Date().toISOString(), type: test.type, total: items.length, topics,
    score: items.filter((i) => i.verdict?.passed).length,
    minutes: Math.max(1, Math.round((Math.min(Date.now(), test.endsAt) - test.startedAt) / 60000)),
  }
  update((p) => {
    const questions = { ...p.questions }
    for (const item of items) {
      if (!item.sql.trim()) continue
      const id = item.question.id
      const q = questions[id] ?? { tries: 0, correct: 0 }
      const passed = Boolean(item.verdict?.passed)
      questions[id] = { ...q, tries: q.tries + 1, correct: q.correct + (passed ? 1 : 0), solvedAt: q.solvedAt ?? (passed ? today() : undefined) }
    }
    const answered = items.filter((i) => i.sql.trim()).length
    // Topic scores for answered questions are already in `questions`; keep only skipped ones here.
    const skipped: TestRecord['topics'] = {}
    for (const i of items) if (!i.sql.trim()) (skipped[i.question.topic] ??= { correct: 0, total: 0 }).total++
    return { ...p, questions, active: undefined, tests: [...p.tests, { ...record, topics: skipped }], activity: { ...p.activity, [today()]: (p.activity[today()] ?? 0) + answered } }
  })
  return { record, items }
}

export default function Tests() {
  const { active, tests } = useProgress()
  const [report, setReport] = useState(lastReport)
  const [submitting, setSubmitting] = useState(Boolean(grading))

  async function submit(test: ActiveTest) {
    setSubmitting(true)
    grading ??= grade(test)
    lastReport = await grading
    grading = undefined
    setReport(lastReport)
    setSubmitting(false)
  }
  useEffect(() => { if (grading) grading.then((r) => { setReport(r); setSubmitting(false) }) }, [])

  if (submitting) return <p role="status" className="card">Marking your answers against all test cases…</p>
  if (active) return <Exam test={active} onSubmit={() => submit(active)} />
  if (report) return <Results report={report} onClose={() => { lastReport = undefined; setReport(undefined) }} />

  return (
    <div className="space-y-4">
      <h1>Mock tests</h1>
      <p className="text-sm text-muted">Questions are picked at random. The timer keeps running if you leave the page, and the test is submitted automatically when time is up. Results and solutions appear only after submission.</p>
      <div className="grid gap-3 md:grid-cols-3">
        {testTypes.map((t) => {
          const count = Object.values(t.mix).reduce((a, b) => a + b, 0)
          return (
            <div key={t.id} className="card flex flex-col gap-2">
              <h2>{t.minutes}-minute {t.name.toLowerCase()}</h2>
              <p className="text-sm text-muted">{count} questions · {t.blurb}</p>
              <p className="text-xs text-muted">{Object.entries(t.mix).filter(([, n]) => n).map(([d, n]) => `${n} ${d}`).join(' · ')}</p>
              <button className="btn btn-primary mt-auto" onClick={() => {
                const now = Date.now()
                update((p) => ({ ...p, active: { type: t.id, ids: buildTest(t).map((q) => q.id), answers: {}, current: 0, startedAt: now, endsAt: now + t.minutes * 60000 } }))
              }}>Start test</button>
            </div>
          )
        })}
      </div>
      <section className="card">
        <h2 className="mb-2">Past results</h2>
        {tests.length ? (
          <div className="overflow-x-auto">
            <table className="data">
              <thead><tr><th>Date</th><th>Test</th><th>Score</th><th>Time used</th></tr></thead>
              <tbody>{[...tests].reverse().map((t) => <tr key={t.at}><td>{new Date(t.at).toLocaleString()}</td><td>{testTypes.find((x) => x.id === t.type)?.name ?? t.type}</td><td>{t.score}/{t.total}</td><td>{t.minutes} min</td></tr>)}</tbody>
            </table>
          </div>
        ) : <p className="text-sm text-muted">No tests taken yet.</p>}
      </section>
    </div>
  )
}

function Exam({ test, onSubmit }: { test: ActiveTest; onSubmit: () => void }) {
  const [now, setNow] = useState(Date.now())
  const [run, setRun] = useState<ExecResult>()
  const [schema, setSchema] = useState<SchemaInfo>()
  const [note, setNote] = useState('')
  const submitted = useRef(false)
  const id = test.ids[test.current]
  const question = questionById.get(id)!
  const sql = test.answers[id] ?? ''
  const left = Math.max(0, Math.ceil((test.endsAt - now) / 1000))

  const finish = () => { if (!submitted.current) { submitted.current = true; onSubmit() } }
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(timer) }, [])
  useEffect(() => { if (left === 0) finish() })
  useEffect(() => { setRun(undefined); setNote('') }, [id])

  const patch = (change: Partial<ActiveTest>) => update((p) => (p.active ? { ...p, active: { ...p.active, ...change } } : p))
  async function doRun() {
    if (!sql.trim()) return
    setNote('')
    try {
      const out = await call<'run'>({ type: 'run', question, sql })
      setRun(out)
    } catch (e) { setNote((e as Error).message) }
  }
  const answered = test.ids.filter((x) => test.answers[x]?.trim()).length

  return (
    <div className="space-y-4">
      <div className="card sticky top-[50px] z-[5] flex flex-wrap items-center gap-3 lg:top-2">
        <p className={`font-mono text-xl font-semibold ${left < 60 ? 'text-bad' : ''}`} role="timer" aria-label="Time left">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
        <div className="flex flex-wrap gap-1">
          {test.ids.map((x, i) => (
            <button key={x} className={`btn !px-3 ${i === test.current ? 'btn-primary' : test.answers[x]?.trim() ? 'bg-soft' : ''}`} aria-label={`Question ${i + 1}${test.answers[x]?.trim() ? ', answered' : ''}`} onClick={() => patch({ current: i })}>{i + 1}</button>
          ))}
        </div>
        <span className="ml-auto text-sm text-muted">{answered}/{test.ids.length} answered</span>
        <button className="btn" onClick={() => { if (confirm('Quit this test? Your answers will be discarded and no score recorded.')) update((p) => ({ ...p, active: undefined })) }}>Quit</button>
        <button className="btn btn-primary" onClick={() => { if (confirm(`Submit the test now? ${answered} of ${test.ids.length} questions answered.`)) finish() }}>Submit test</button>
      </div>
      <div className="flex items-center gap-2"><h1>Question {test.current + 1}</h1><Badge difficulty={question.difficulty} /></div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card"><Problem key={id} question={question} onSchema={setSchema} /></div>
        <div className="card space-y-3 self-start">
          <SqlEditor key={id} value={sql} onChange={(v) => patch({ answers: { ...test.answers, [id]: v } })} onRun={doRun} schema={schema} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={doRun} disabled={!sql.trim()}>▶ Run</button>
            {test.current > 0 && <button className="btn" onClick={() => patch({ current: test.current - 1 })}>← Previous</button>}
            {test.current < test.ids.length - 1 && <button className="btn" onClick={() => patch({ current: test.current + 1 })}>Next →</button>}
          </div>
          <p className="text-xs text-muted">Your answer is saved as you type and marked when you submit the test.</p>
          {note && <p role="alert" className="text-sm text-bad">{note}</p>}
          {run && <RunOutput run={run} />}
        </div>
      </div>
    </div>
  )
}

function Results({ report, onClose }: { report: Report; onClose: () => void }) {
  const { record, items } = report
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h1>Test results</h1><button className="btn" onClick={onClose}>Back to tests</button></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Final score" value={`${record.score}/${record.total}`} />
        <Stat label="Percentage" value={`${Math.round((record.score / record.total) * 100)}%`} />
        <Stat label="Time used" value={`${record.minutes} min`} />
      </div>
      <section className="card space-y-3">
        <h2>Topic-wise performance</h2>
        {Object.entries(record.topics).map(([topic, t]) => (
          <div key={topic}>
            <p className="mb-1 flex justify-between text-sm"><Link className="underline" to={`/learn/${topic}`}>{lessonById.get(topic)!.title}</Link><span className="text-muted">{t.correct}/{t.total}</span></p>
            <ProgressBar value={t.correct} max={t.total} label={topic} />
          </div>
        ))}
      </section>
      {items.map(({ question, sql, verdict, error }, i) => (
        <details key={question.id} className="card">
          <summary className="cursor-pointer">
            <span className={`mr-2 font-semibold ${verdict?.passed ? 'text-ok' : 'text-bad'}`}>{verdict?.passed ? '✓ Correct' : sql.trim() ? '✗ Incorrect' : '○ Not answered'}</span>
            Q{i + 1}. {question.title}
          </summary>
          <div className="mt-3 space-y-2 text-sm">
            <p><Rich text={question.prompt} /></p>
            {sql.trim() && <><p className="font-semibold">Your answer</p><pre className="code">{sql}</pre></>}
            {error && <p className="text-bad">{error}</p>}
            {verdict && !verdict.passed && <ul className="text-muted">{verdict.cases.map((c) => <li key={c.name}>{c.passed ? '✓' : '✗'} {c.name}: {c.message}</li>)}</ul>}
            <p className="font-semibold">Correct solution</p>
            <pre className="code">{question.solution.replace(/; /g, ';\n')}</pre>
            <p><Rich text={question.explanation} /></p>
            <Link className="text-accent underline" to={`/question/${question.id}`}>Practise this question again</Link>
          </div>
        </details>
      ))}
    </div>
  )
}
