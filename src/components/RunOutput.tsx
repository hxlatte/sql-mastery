import type { ExecResult } from '../engine/core'
import { DataTable } from './ui'

export default function RunOutput({ run }: { run: ExecResult }) {
  return (
    <div className="space-y-3" aria-live="polite">
      {run.results.map((r, i) => <DataTable key={i} data={r} caption={run.results.length > 1 ? `Result ${i + 1}` : 'Your output'} />)}
      {run.error && <p role="alert" className="rounded-lg border border-bad px-3 py-2 font-mono text-sm text-bad">Error: {run.error}</p>}
      {!run.error && !run.results.length && <p className="text-sm text-muted">Statement executed. {run.changes} row{run.changes === 1 ? '' : 's'} changed.</p>}
      {run.state && <DataTable data={run.state} caption="State after your statements" />}
      <p className="text-xs text-muted">Finished in {run.ms} ms</p>
    </div>
  )
}
