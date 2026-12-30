import { useSearchParams } from 'react-router-dom'
import { questions } from '../data/questions'
import { lessonById, lessons, levelNames } from '../data/lessons'
import { companies, companyQuestions } from '../data/picks'
import { useProgress } from '../store/progress'
import { difficulties } from '../store/select'
import { QuestionList } from '../components/ui'

export default function Practice() {
  const progress = useProgress()
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true })
  }
  const select = (key: string, label: string, options: [string, string][]) => (
    <select className="field" aria-label={label} value={get(key)} onChange={(e) => set(key, e.target.value)}>
      <option value="">{label}: all</option>
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  )

  const search = get('q').toLowerCase()
  const inCompany = get('company') ? new Set(companyQuestions.get(get('company'))?.map((q) => q.id)) : null
  const list = questions.filter((q) => {
    const s = progress.questions[q.id]
    return (!get('level') || lessonById.get(q.topic)!.level === Number(get('level')))
      && (!get('topic') || q.topic === get('topic'))
      && (!get('difficulty') || q.difficulty === get('difficulty'))
      && (!inCompany || inCompany.has(q.id))
      && (!get('status') || get('status') === (s?.solvedAt ? 'solved' : s?.tries ? 'attempted' : 'new'))
      && (!search || `${q.title} ${q.prompt}`.toLowerCase().includes(search))
  })

  return (
    <div className="space-y-4">
      <h1>Question bank</h1>
      <div className="flex flex-wrap gap-2">
        <input className="field" type="search" placeholder="Search questions" aria-label="Search questions" value={get('q')} onChange={(e) => set('q', e.target.value)} />
        {select('level', 'Level', levelNames.map((n, i) => [String(i + 1), `${i + 1}. ${n}`]))}
        {select('topic', 'Topic', lessons.map((l) => [l.id, l.title]))}
        {select('difficulty', 'Difficulty', difficulties.map((d) => [d, d]))}
        {select('company', 'Company style', companies.map((c) => [c.id, `${c.name}-style`]))}
        {select('status', 'Status', [['new', 'Not attempted'], ['attempted', 'Attempted'], ['solved', 'Solved']])}
        {params.size > 0 && <button className="btn" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
      </div>
      <p className="text-sm text-muted">{list.length} of {questions.length} questions</p>
      <QuestionList list={list} />
    </div>
  )
}
