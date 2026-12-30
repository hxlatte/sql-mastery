import { useCallback, useEffect, useState } from 'react'
import { datasets } from '../data/datasets'
import type { ExecResult } from '../engine/core'
import type { SchemaInfo } from '../engine/protocol'
import { call } from '../engine/client'
import SqlEditor from '../components/SqlEditor'
import RunOutput from '../components/RunOutput'
import Schema from '../components/Schema'

const KEY = 'sql-mastery:playground'
const starter = `-- Run several statements at once. Changes persist until you press "Reset database".
SELECT * FROM employees LIMIT 5;

SELECT dept_id, COUNT(*) AS people
FROM employees
GROUP BY dept_id;`

export default function Playground() {
  const [dataset, setDataset] = useState('company')
  const [sql, setSql] = useState(() => localStorage.getItem(KEY) ?? starter)
  const [schema, setSchema] = useState<SchemaInfo>()
  const [run, setRun] = useState<ExecResult>()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(() => call<'playSchema'>({ type: 'playSchema', dataset }).then(setSchema, (e) => setNote(e.message)), [dataset])
  useEffect(() => { setSchema(undefined); setRun(undefined); setNote(''); refresh() }, [refresh])

  const edit = (v: string) => { setSql(v); localStorage.setItem(KEY, v) }
  async function execute() {
    if (busy || !sql.trim()) return
    setBusy(true)
    setNote('')
    try { setRun(await call<'play'>({ type: 'play', dataset, sql })) } catch (e) { setRun(undefined); setNote((e as Error).message) }
    await refresh()
    setBusy(false)
  }
  async function reset() {
    await call<'reset'>({ type: 'reset', dataset })
    setRun(undefined)
    setNote('Database restored to its original sample data.')
    refresh()
  }

  return (
    <div className="space-y-4">
      <h1>SQL playground</h1>
      <p className="text-sm text-muted">A real SQLite database running in your browser. Nothing is sent to a server.</p>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="card space-y-3 self-start">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm font-medium">Database{' '}
              <select className="field" value={dataset} onChange={(e) => setDataset(e.target.value)}>
                {Object.entries(datasets).map(([id, d]) => <option key={id} value={id}>{d.name}</option>)}
              </select>
            </label>
            <button className="btn btn-primary" onClick={execute} disabled={busy}>▶ Run all (Ctrl+Enter)</button>
            <button className="btn" onClick={reset}>Reset database</button>
          </div>
          <SqlEditor value={sql} onChange={edit} onRun={execute} schema={schema} height="300px" />
          {note && <p className="text-sm text-muted" role="status">{note}</p>}
          {run && <RunOutput run={run} />}
        </div>
        <div className="card space-y-2 self-start">
          <h2>Tables</h2>
          {schema ? <Schema schema={schema} /> : <p className="text-sm text-muted">Loading database…</p>}
        </div>
      </div>
    </div>
  )
}
