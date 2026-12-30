import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { companies, companyQuestions } from '../data/picks'
import { lessonById } from '../data/lessons'
import { useProgress } from '../store/progress'
import { difficulties } from '../store/select'
import { QuestionList } from '../components/ui'

export default function Companies() {
  const progress = useProgress()
  const [params, setParams] = useSearchParams()
  const company = companies.find((c) => c.id === params.get('c')) ?? companies[0]
  const all = companyQuestions.get(company.id)!
  const [topic, setTopic] = useState('')
  const list = all.filter((q) => !topic || q.topic === topic)

  return (
    <div className="space-y-4">
      <h1>Company-wise preparation</h1>
      <p className="card text-sm">
        <strong>These are practice questions, not real company questions.</strong> Each set is a selection from this app’s own question bank, chosen to match topics that candidates commonly expect in that kind of assessment. No verified previous-year questions are included, and this site is not affiliated with any of these companies.
      </p>
      <div className="flex flex-wrap gap-2">
        {companies.map((c) => (
          <button key={c.id} className={`btn ${c.id === company.id ? 'btn-primary' : ''}`} aria-pressed={c.id === company.id} onClick={() => { setTopic(''); setParams({ c: c.id }, { replace: true }) }}>{c.name}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm"><strong>{company.name}-style:</strong> {company.focus} <span className="text-muted">{all.filter((q) => progress.questions[q.id]?.solvedAt).length}/{all.length} solved</span></p>
        <select className="field" aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">Topic: all</option>
          {[...new Set(all.map((q) => q.topic))].map((t) => <option key={t} value={t}>{lessonById.get(t)!.title}</option>)}
        </select>
      </div>
      {difficulties.map((d) => {
        const group = list.filter((q) => q.difficulty === d)
        return group.length > 0 && <section key={d} className="space-y-2"><h2>{d} ({group.length})</h2><QuestionList list={group} /></section>
      })}
    </div>
  )
}
