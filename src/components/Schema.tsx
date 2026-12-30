import type { SchemaInfo } from '../engine/protocol'
import { DataTable } from './ui'

export default function Schema({ schema, open = [] }: { schema: SchemaInfo; open?: string[] }) {
  return (
    <div className="space-y-2">
      {schema.tables.map((t) => (
        <details key={t.name} open={open.includes(t.name)} className="rounded-lg border border-line">
          <summary className="cursor-pointer px-3 py-2 text-sm font-semibold">
            {t.name} <span className="font-normal text-muted">({t.kind === 'view' ? 'view' : `${t.sample.rows.length} rows`})</span>
          </summary>
          <div className="space-y-2 border-t border-line p-3">
            <p className="flex flex-wrap gap-1.5 text-xs">
              {t.columns.map((c) => (
                <span key={c.name} className="rounded border border-line px-1.5 py-0.5">
                  <strong>{c.name}</strong> <span className="text-muted">{c.type}{c.pk ? ' · PK' : ''}</span>
                </span>
              ))}
            </p>
            <DataTable data={t.sample} />
          </div>
        </details>
      ))}
      {schema.others.length > 0 && <p className="text-xs text-muted">{schema.others.map((o) => `${o.kind}: ${o.name}`).join(' · ')}</p>}
    </div>
  )
}
