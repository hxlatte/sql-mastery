import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { lessons, levelNames } from '../data/lessons'
import { questions } from '../data/questions'
import { exportProgress, importProgress, resetProgress, today, useProgress } from '../store/progress'
import { streak, summary, topicStats, TOPIC_GOAL } from '../store/select'
import { ProgressBar, Stat } from '../components/ui'

const axis = { stroke: 'var(--muted)', fontSize: 12, tickLine: false }
const tooltip = { contentStyle: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 8 }, labelStyle: { color: 'var(--ink)' }, itemStyle: { color: 'var(--ink)' }, cursor: { fill: 'var(--accent-soft)' } }

export default function Dashboard() {
  const progress = useProgress()
  const s = summary(progress)
  const overall = Math.round((s.solved / questions.length) * 100)
  const next = lessons.find((l) => !topicStats(progress, l.id).complete)
  const file = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 13 + i)
    const key = today(d)
    return { day: key.slice(5), Submissions: progress.activity[key] ?? 0 }
  })
  const scores = progress.tests.slice(-10).map((t, i) => ({ test: `#${Math.max(0, progress.tests.length - 10) + i + 1}`, Score: Math.round((t.score / t.total) * 100) }))

  function download() {
    const url = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: `sql-mastery-backup-${today()}.json` }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1>Dashboard</h1>
        {next && <Link className="btn btn-primary" to={`/learn/${next.id}`}>{s.solved ? 'Continue' : 'Start'}: {next.title} →</Link>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Overall progress" value={`${overall}%`} hint={`${s.solved} of ${questions.length} questions solved`} />
        <Stat label="Topics completed" value={`${s.topicsComplete}/${lessons.length}`} hint={`Solve ${TOPIC_GOAL} questions to complete a topic`} />
        <Stat label="Accuracy" value={s.accuracy === null ? '—' : `${s.accuracy}%`} hint={s.tries ? `${s.tries} submission${s.tries === 1 ? '' : 's'}` : 'No submissions yet'} />
        <Stat label="Current streak" value={`${streak(progress)} day${streak(progress) === 1 ? '' : 's'}`} hint="Days with a daily challenge solved" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2>Solved by difficulty</h2>
          {s.byDifficulty.map((d) => (
            <div key={d.name}>
              <p className="mb-1 flex justify-between text-sm"><span>{d.name}</span><span className="text-muted">{d.solved}/{d.total}</span></p>
              <ProgressBar value={d.solved} max={d.total} label={`${d.name} solved`} />
            </div>
          ))}
          <h2 className="pt-2">Solved by level</h2>
          {levelNames.map((name, i) => {
            const stats = lessons.filter((l) => l.level === i + 1).map((l) => topicStats(progress, l.id))
            const solved = stats.reduce((n, t) => n + t.solved, 0)
            const total = stats.reduce((n, t) => n + t.total, 0)
            return (
              <div key={name}>
                <p className="mb-1 flex justify-between text-sm"><span>{i + 1}. {name}</span><span className="text-muted">{solved}/{total}</span></p>
                <ProgressBar value={solved} max={total} label={`${name} solved`} />
              </div>
            )
          })}
        </section>

        <div className="space-y-4">
          <section className="card">
            <h2 className="mb-2">Submissions, last 14 days</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={days} margin={{ left: -24 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="day" {...axis} />
                <YAxis allowDecimals={false} {...axis} axisLine={false} />
                <Tooltip {...tooltip} />
                <Bar dataKey="Submissions" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </section>
          <section className="card">
            <h2 className="mb-2">Mock test scores (%)</h2>
            {scores.length ? (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={scores} margin={{ left: -24, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="test" {...axis} />
                  <YAxis domain={[0, 100]} {...axis} axisLine={false} />
                  <Tooltip {...tooltip} cursor={{ stroke: 'var(--line)' }} />
                  <Line dataKey="Score" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted">No mock tests taken yet. <Link className="text-accent underline" to="/tests">Take one</Link></p>}
          </section>
        </div>
      </div>

      <section className="card">
        <h2 className="mb-2">Topics to revise</h2>
        {s.weak.length ? (
          <ul className="flex flex-wrap gap-2">
            {s.weak.map((w) => <li key={w.lesson.id}><Link className="btn" to={`/learn/${w.lesson.id}`}>{w.lesson.title} · {Math.round(w.accuracy! * 100)}%</Link></li>)}
          </ul>
        ) : <p className="text-sm text-muted">{s.tries ? 'No weak topics right now.' : 'Submit some answers and topics below 60% accuracy will appear here.'}</p>}
      </section>

      <section className="card space-y-2">
        <h2>Your data</h2>
        <p className="text-sm text-muted">Progress is stored only in this browser. Download a backup before clearing browser data or switching devices.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={download}>Download backup</button>
          <button className="btn" onClick={() => file.current?.click()}>Restore backup</button>
          <button className="btn text-bad" onClick={() => { if (confirm('Delete all saved progress in this browser? This cannot be undone.')) { resetProgress(); setNote('Progress cleared.') } }}>Reset progress</button>
          <input ref={file} type="file" accept="application/json" className="hidden" aria-label="Backup file" onChange={async (e) => {
            const chosen = e.target.files?.[0]
            e.target.value = ''
            if (!chosen || !confirm('Replace the progress in this browser with the backup?')) return
            try { importProgress(await chosen.text()); setNote('Backup restored.') } catch (err) { setNote((err as Error).message) }
          }} />
        </div>
        {note && <p className="text-sm" role="status">{note}</p>}
      </section>
    </div>
  )
}
