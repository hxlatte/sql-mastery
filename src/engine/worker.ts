import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { createDb, execute, expectedOutput, judge, type ResultSet } from './core'
import type { Request, SchemaInfo } from './protocol'

const ready: Promise<SqlJsStatic> = initSqlJs({ locateFile: () => wasmUrl, useOldExtensionFunctions: false } as object)
/** Playground databases persist between runs until reset. */
const playground = new Map<string, Database>()

function playDb(SQL: SqlJsStatic, dataset: string) {
  let db = playground.get(dataset)
  if (!db) playground.set(dataset, (db = createDb(SQL, dataset)))
  return db
}

function schema(db: Database): SchemaInfo {
  const quote = (n: string) => `"${n.replaceAll('"', '""')}"`
  const list = execute(db, "SELECT name, type, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, rowid").results[0]?.rows ?? []
  return {
    tables: list.filter((r) => r[1] === 'table' || r[1] === 'view').map(([name, type]) => {
      const n = String(name)
      const columns = (execute(db, `SELECT name, type, pk FROM pragma_table_info(${quote(n)})`).results[0]?.rows ?? []).map((c) => ({ name: String(c[0]), type: String(c[1]), pk: Number(c[2]) > 0 }))
      const sample: ResultSet = execute(db, `SELECT * FROM ${quote(n)}`, 100).results[0] ?? { columns: columns.map((c) => c.name), rows: [] }
      return { name: n, kind: String(type), columns, sample }
    }),
    others: list.filter((r) => r[1] === 'index' || r[1] === 'trigger').filter((r) => r[2]).map((r) => ({ kind: String(r[1]), name: String(r[0]) })),
  }
}

async function handle(req: Request) {
  const SQL = await ready
  switch (req.type) {
    case 'play': return execute(playDb(SQL, req.dataset), req.sql)
    case 'playSchema': return schema(playDb(SQL, req.dataset))
    case 'reset': {
      playground.get(req.dataset)?.close()
      playground.delete(req.dataset)
      return true
    }
    case 'schema': {
      const db = createDb(SQL, req.dataset, undefined, req.setup)
      try { return schema(db) } finally { db.close() }
    }
    case 'example': {
      const db = createDb(SQL, req.dataset)
      try { return execute(db, req.sql) } finally { db.close() }
    }
    case 'run': {
      const { question } = req
      const db = createDb(SQL, question.dataset, undefined, question.setup)
      try {
        const out = execute(db, req.sql)
        if (question.check && !out.error) {
          const state = execute(db, question.check).results.at(-1)
          if (state) out.state = state
        }
        return out
      } finally { db.close() }
    }
    case 'expected': return expectedOutput(SQL, req.question)
    case 'judge': return judge(SQL, req.question, req.sql)
  }
}

self.onmessage = async (event: MessageEvent<{ id: number; req: Request }>) => {
  const { id, req } = event.data
  try {
    self.postMessage({ id, ok: true, value: await handle(req) })
  } catch (e) {
    self.postMessage({ id, ok: false, error: e instanceof Error ? e.message : String(e) })
  }
}
ready.then(() => self.postMessage({ ready: true }))
