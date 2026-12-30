// Runs every reference solution against every test database and reports problems.
import initSqlJs from 'sql.js'
import { questions } from '../src/data/questions'
import { datasets } from '../src/data/datasets'
import { lessons } from '../src/data/lessons'
import { compare, createDb, execute, expectedOutput, isOrdered, judge } from '../src/engine/core'

const SQL = await initSqlJs({ useOldExtensionFunctions: false } as object)
const problems: string[] = []
const dump = process.argv.includes('--dump')

const ids = new Set<string>()
const titles = new Set<string>()
for (const q of questions) {
  if (ids.has(q.id)) problems.push(`${q.id}: duplicate id`)
  if (titles.has(q.title)) problems.push(`${q.id}: duplicate title "${q.title}"`)
  ids.add(q.id)
  titles.add(q.title)
  if (!datasets[q.dataset]) { problems.push(`${q.id}: unknown dataset`); continue }
  try {
    const sample = expectedOutput(SQL, q)
    expectedOutput(SQL, q, 0)
    expectedOutput(SQL, q, 1)
    if (!sample.rows.length) problems.push(`${q.id}: sample output is empty`)
    if (!judge(SQL, q, q.solution).passed) problems.push(`${q.id}: solution fails its own tests`)

    // Ambiguity check: the answer must not depend on SQLite's arbitrary row order.
    if (!q.check) {
      for (const variant of [undefined, 0, 1]) {
        const db = createDb(SQL, q.dataset, variant, q.setup)
        db.exec('PRAGMA reverse_unordered_selects = ON')
        const reversed = execute(db, q.solution, 5000).results.at(-1)!
        const diff = compare(expectedOutput(SQL, q, variant), reversed, isOrdered(q.solution))
        db.close()
        if (diff) { problems.push(`${q.id}: nondeterministic (${diff})`); break }
      }
    }
    // Doing nothing must never pass.
    const nothing = q.check ? 'SELECT 1' : 'SELECT -987654'
    if (judge(SQL, q, nothing).passed) problems.push(`${q.id}: an empty answer passes`)
    if (dump) console.log(`${q.id} | ${q.title} | ${sample.rows.length}r | ${JSON.stringify(sample.rows.slice(0, 4))}`)
  } catch (e) {
    problems.push(e instanceof Error && e.message.startsWith(q.id) ? e.message : `${q.id}: ${String(e)}`)
  }
}

for (const l of lessons) {
  const n = questions.filter((q) => q.topic === l.id).length
  if (n < 5 || n > 10) problems.push(`lesson ${l.id}: ${n} questions (need 5-10)`)
  for (const ex of l.examples) {
    const db = createDb(SQL, ex.dataset)
    const run = execute(db, ex.sql)
    db.close()
    const intended = ['Block a change', 'A CHECK violation'].includes(ex.title)
    if (Boolean(run.error) !== intended) problems.push(`lesson ${l.id} / ${ex.title}: ${run.error ?? 'expected an error'}`)
  }
}
for (const q of questions) if (!lessons.some((l) => l.id === q.topic)) problems.push(`${q.id}: no lesson for topic`)
console.log(`${lessons.length} lessons checked`)
console.log(`${questions.length} questions checked, ${problems.length} problem(s)`)
for (const p of problems) console.log('  ' + p)
process.exit(problems.length ? 1 : 0)
