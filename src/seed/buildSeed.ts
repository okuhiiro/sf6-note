import type { Move, MoveCategory } from '../db'

export type SeedMove = Omit<Move, 'id' | 'characterId' | 'createdAt' | 'updatedAt'>

// カテゴリ別の技一覧に category・cancel・officialNotes をまとめて付与する
export const buildSeed = (
  groups: Record<MoveCategory, SeedMove[]>,
  cancel: Record<string, string>,
  notes: Record<string, string[]>,
): SeedMove[] =>
  (Object.entries(groups) as [MoveCategory, SeedMove[]][])
    .flatMap(([category, list]) => list.map(m => ({ ...m, category })))
    .map(m => ({
      ...m,
      cancel: cancel[m.notation],
      officialNotes: notes[m.notation]?.join('\n'),
    }))
