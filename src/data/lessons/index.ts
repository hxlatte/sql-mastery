import level1 from './level1'
import level2 from './level2'
import level3 from './level3'
import level4 from './level4'
import level5 from './level5'
import type { Lesson } from './types'

export const lessons: Lesson[] = [...level1, ...level2, ...level3, ...level4, ...level5]
export const lessonById = new Map(lessons.map((x) => [x.id, x]))
export const levelNames = ['SQL Fundamentals', 'Intermediate SQL', 'Joins and Subqueries', 'Advanced SQL', 'Database Concepts']
