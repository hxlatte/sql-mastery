export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export interface Question {
  id: string
  topic: string
  difficulty: Difficulty
  title: string
  prompt: string
  dataset: string
  solution: string
  hint: string
  explanation: string
  /** For statements that change the database: this query inspects the resulting state. */
  check?: string
  /** Statements run after the learner's SQL; failures are ignored (used to test constraints). */
  probe?: string[]
  /** Extra SQL run before the learner's SQL. */
  setup?: string
  /** Keywords the answer must use, when the final state alone cannot show the technique. */
  mustUse?: string[]
}

type Extra = Partial<Pick<Question, 'check' | 'probe' | 'setup' | 'dataset' | 'mustUse'>>
type Draft = Omit<Question, 'id' | 'topic' | 'dataset'> & Extra

const levels = { E: 'Easy', M: 'Medium', H: 'Hard' } as const

export function q(d: keyof typeof levels, title: string, prompt: string, solution: string, hint: string, explanation: string, extra: Extra = {}): Draft {
  return { difficulty: levels[d], title, prompt, solution, hint, explanation, ...extra }
}

export function topic(id: string, dataset: string, list: Draft[]): Question[] {
  return list.map((draft, i) => ({ ...draft, id: `${id}-${i + 1}`, topic: id, dataset: draft.dataset ?? dataset }))
}
