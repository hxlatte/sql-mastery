import type { Replies, Request } from './protocol'

const TIMEOUT_MS = 8000
type Pending = { resolve: (v: never) => void; reject: (e: Error) => void }

let worker: Worker
let ready: Promise<void>
let nextId = 0
const pending = new Map<number, Pending>()
/** Requests run one at a time so a timeout can be blamed on the right query. */
let queue: Promise<unknown> = Promise.resolve()

function start() {
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  let markReady: () => void
  ready = new Promise((resolve) => (markReady = resolve))
  worker.onmessage = (e) => {
    if (e.data.ready) return markReady()
    const p = pending.get(e.data.id)
    pending.delete(e.data.id)
    if (e.data.ok) p?.resolve(e.data.value as never)
    else p?.reject(new Error(e.data.error))
  }
}
start()

function send<T>(req: Request): Promise<T> {
  return ready.then(() => new Promise<T>((resolve, reject) => {
    const id = ++nextId
    const timer = setTimeout(() => {
      pending.delete(id)
      worker.terminate()
      start()
      reject(new Error('The query ran for more than 8 seconds and was stopped. Check for an endless recursive CTE or a huge cross join. Playground databases were reset.'))
    }, TIMEOUT_MS)
    pending.set(id, {
      resolve: (v) => { clearTimeout(timer); resolve(v) },
      reject: (e) => { clearTimeout(timer); reject(e) },
    })
    worker.postMessage({ id, req })
  }))
}

export function call<K extends Request['type']>(req: Extract<Request, { type: K }>): Promise<Replies[K]> {
  const result = queue.then(() => send<Replies[K]>(req))
  queue = result.catch(() => undefined)
  return result
}
