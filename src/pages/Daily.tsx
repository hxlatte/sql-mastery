import { dailyQuestions } from '../data/picks'
import { today, useProgress } from '../store/progress'
import { streak, summary } from '../store/select'
import { ProgressBar, QuestionList, Stat } from '../components/ui'

export default function Daily() {
  const progress = useProgress()
  const date = today()
  const list = dailyQuestions(date)
  const done = list.filter((q) => progress.daily[date]?.includes(q.id)).length
  const s = summary(progress)
  const history = Object.entries(progress.daily).sort(([a], [b]) => b.localeCompare(a)).slice(0, 14)

  return (
    <div className="space-y-4">
      <h1>Daily challenge</h1>
      <p className="text-sm text-muted">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}. One easy, one medium and one hard question. Solving at least one keeps your streak.</p>
      <div className="card space-y-2">
        <p className="text-sm font-semibold">{done === 3 ? 'All three done for today. Well done!' : `${done} of 3 completed today`}</p>
        <ProgressBar value={done} max={3} label="Daily completion" />
        <p className="text-xs text-muted">A question counts when you submit a correct answer today, even if you solved it before.</p>
      </div>
      <QuestionList list={list} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Current streak" value={`${streak(progress)} 🔥`} />
        <Stat label="Total questions solved" value={s.solved} />
        <Stat label="Accuracy" value={s.accuracy === null ? '—' : `${s.accuracy}%`} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {s.byDifficulty.map((d) => <Stat key={d.name} label={`${d.name} solved`} value={d.solved} hint={`of ${d.total}`} />)}
      </div>
      <section className="card">
        <h2 className="mb-2">Recent days</h2>
        {history.length ? (
          <ul className="text-sm">{history.map(([day, ids]) => <li key={day} className="flex justify-between border-b border-line py-1 last:border-0"><span>{day}</span><span className="text-muted">{ids.length}/3 solved</span></li>)}</ul>
        ) : <p className="text-sm text-muted">No daily challenges completed yet.</p>}
      </section>
    </div>
  )
}
