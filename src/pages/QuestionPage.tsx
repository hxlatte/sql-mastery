import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { questionById, questions } from '../data/questions'
import { lessonById } from '../data/lessons'
import { datasets } from '../data/datasets'
import { dailyQuestions } from '../data/picks'
import type { Question } from '../data/types'
import type { ExecResult, JudgeResult, ResultSet } from '../engine/core'
import type { SchemaInfo } from '../engine/protocol'
import { call } from '../engine/client'
import { patchQuestion, recordSubmission, today, useProgress } from '../store/progress'
import SqlEditor from '../components/SqlEditor'
import RunOutput from '../components/RunOutput'
import Schema from '../components/Schema'
import { Badge, DataTable, Rich } from '../components/ui'

export default function QuestionPage() {
  const question = questionById.get(useParams().id ?? '')
  if (!question) return <p>Question not found. <Link className="text-accent underline" to="/practice">Back to the question bank</Link></p>
  return <Workspace key={question.id} question={question} />
}

/** Schema, sample rows and expected output: everything the learner may see before answering. */
export function Problem({ question, onSchema }: { question: Question; onSchema?: (s: SchemaInfo) => void }) {
  const [schema, setSchema] = useState<SchemaInfo>()
  const [expected, setExpected] = useState<ResultSet>()
  const [failure, setFailure] = useState('')

  useEffect(() => {
    let live = true
    setSchema(undefined)
    setExpected(undefined)
    setFailure('')
    const fail = (e: Error) => live && setFailure(e.message)
    call<'schema'>({ type: 'schema', dataset: question.dataset, setup: question.setup }).then((s) => { if (live) { setSchema(s); onSchema?.(s) } }, fail)
    call<'expected'>({ type: 'expected', question }).then((r) => live && setExpected(r), fail)
    return () => { live = false }
  }, [question, onSchema])

  const text = `${question.prompt} ${question.solution}`
  const used = schema?.tables.filter((t) => new RegExp(`\\b${t.name}\\b`).test(text)).map((t) => t.name)

  return (
    <div className="min-w-0 space-y-4">
      <p className="leading-relaxed"><Rich text={question.prompt} /></p>
      <section className="space-y-2">
        <h2>Database schema and sample data</h2>
        <p className="text-xs text-muted">{datasets[question.dataset].name}: {datasets[question.dataset].description}</p>
        {schema ? <Schema key={question.id} schema={schema} open={used} /> : <p className="text-sm text-muted">Loading database…</p>}
      </section>
      <section className="space-y-2">
        <h2>Expected output</h2>
        {question.check && <p className="text-xs text-muted">This exercise changes the database. The table below is what an inspection query returns after a correct answer.</p>}
        {expected ? <DataTable data={expected} /> : <p className="text-sm text-muted">{failure || 'Calculating…'}</p>}
      </section>
    </div>
  )
}

function Workspace({ question }: { question: Question }) {
  const progress = useProgress()
  const saved = progress.questions[question.id]
  const testActive = Boolean(progress.active)
  const [sql, setSql] = useState(saved?.draft ?? '')
  const [schema, setSchema] = useState<SchemaInfo>()
  const [run, setRun] = useState<ExecResult>()
  const [verdict, setVerdict] = useState<JudgeResult>()
  const [hint, setHint] = useState(false)
  const [solution, setSolution] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const index = questions.indexOf(question)
  const lesson = lessonById.get(question.topic)!
  const edit = (v: string) => { setSql(v); patchQuestion(question.id, { draft: v }) }

  async function attempt(job: () => Promise<void>) {
    if (!sql.trim() || busy) return
    setBusy(true)
    setError('')
    try { await job() } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  const doRun = () => attempt(async () => { setVerdict(undefined); setRun(await call<'run'>({ type: 'run', question, sql })) })
  const doSubmit = () => attempt(async () => {
    const result = await call<'judge'>({ type: 'judge', question, sql })
    setRun(undefined)
    setVerdict(result)
    recordSubmission(question.id, result.passed, dailyQuestions(today()).map((q) => q.id))
  })
  const reveal = () => { setSolution(true); if (!saved?.revealed) patchQuestion(question.id, { revealed: true }) }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-1">{question.title}</h1>
        <Badge difficulty={question.difficulty} />
        <Link to={`/learn/${lesson.id}`} className="text-sm text-accent underline">{lesson.title}</Link>
        <span className="ml-auto flex gap-2">
          {index > 0 && <Link className="btn" to={`/question/${questions[index - 1].id}`}>← Previous</Link>}
          {index < questions.length - 1 && <Link className="btn" to={`/question/${questions[index + 1].id}`}>Next →</Link>}
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card"><Problem question={question} onSchema={setSchema} /></div>

        <div className="card space-y-3 self-start">
          <SqlEditor value={sql} onChange={edit} onRun={doRun} schema={schema} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={doRun} disabled={busy || !sql.trim()}>▶ Run</button>
            <button className="btn btn-primary" onClick={doSubmit} disabled={busy || !sql.trim() || testActive}>Submit</button>
            <button className="btn" onClick={() => { edit(''); setRun(undefined); setVerdict(undefined) }}>Clear</button>
            {!testActive && <button className="btn" onClick={() => setHint(!hint)} aria-expanded={hint}>{hint ? 'Hide hint' : 'Show hint'}</button>}
            {!testActive && <button className="btn" onClick={() => (solution ? setSolution(false) : reveal())} aria-expanded={solution}>{solution ? 'Hide solution' : 'Show solution'}</button>}
          </div>
          {testActive && <p className="text-sm text-warn">A mock test is running, so submissions, hints and solutions are locked. <Link className="underline" to="/tests">Return to the test</Link></p>}
          {hint && !testActive && <p className="rounded-lg bg-soft px-3 py-2 text-sm"><strong>Hint: </strong><Rich text={question.hint} /></p>}
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          {run && <RunOutput run={run} />}

          {verdict && (
            <div className="space-y-2" aria-live="polite">
              <p className={`font-semibold ${verdict.passed ? 'text-ok' : 'text-bad'}`}>{verdict.passed ? '✓ Accepted: all test cases passed' : '✗ Not yet: see the failing test cases'}</p>
            </div>
          )}
          <div>
            <h2 className="mb-1">Test cases</h2>
            <ul className="space-y-1 text-sm">
              {(verdict?.cases ?? [{ name: 'Sample data' }, { name: 'Hidden: extra rows' }, { name: 'Hidden: changed values' }]).map((c) => (
                <li key={c.name} className="flex gap-2 rounded-lg border border-line px-3 py-1.5">
                  <span className={'passed' in c ? (c.passed ? 'text-ok' : 'text-bad') : 'text-muted'}>{'passed' in c ? (c.passed ? '✓' : '✗') : '○'}</span>
                  <span className="font-medium">{c.name}</span>
                  <span className="ml-auto text-right text-muted">{'message' in c ? c.message : 'Not run'}</span>
                </li>
              ))}
            </ul>
          </div>
          {verdict?.cases[0].actual && (
            <div className="grid gap-2 md:grid-cols-2">
              <DataTable data={verdict.cases[0].expected!} caption="Expected (sample data)" />
              <DataTable data={verdict.cases[0].actual} caption="Yours" />
            </div>
          )}

          {solution && !testActive && (
            <div className="space-y-2 border-t border-line pt-3">
              <h2>Solution</h2>
              <pre className="code"><code>{question.solution.replace(/; /g, ';\n')}</code></pre>
              <p className="text-sm leading-relaxed"><Rich text={question.explanation} /></p>
              <p className="text-xs text-muted">Other queries that produce the same results on every test case are also accepted.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
