import { useMemo, useRef } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { sql, SQLite } from '@codemirror/lang-sql'
import { EditorView, keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { useProgress } from '../store/progress'
import type { SchemaInfo } from '../engine/protocol'

export default function SqlEditor({ value, onChange, onRun, schema, height = '220px' }: { value: string; onChange: (v: string) => void; onRun: () => void; schema?: SchemaInfo; height?: string }) {
  const theme = useProgress().theme ?? 'light'
  const run = useRef(onRun)
  run.current = onRun
  const extensions = useMemo(() => [
    sql({ dialect: SQLite, upperCaseKeywords: true, schema: Object.fromEntries(schema?.tables.map((t) => [t.name, t.columns.map((c) => c.name)]) ?? []) }),
    Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { run.current(); return true } }])),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ 'aria-label': 'SQL editor' }),
  ], [schema])
  return (
    <div className="editor-shell">
      <CodeMirror value={value} onChange={onChange} height={height} theme={theme} extensions={extensions} placeholder="-- Write your SQL here. Ctrl+Enter runs it." />
    </div>
  )
}
