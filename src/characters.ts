import { LILY_SEED } from './seed/lilyMoves'
import { ALEX_SEED } from './seed/alexMoves'
import type { SeedMove } from './seed/buildSeed'

export type CharacterId = 'lily' | 'alex'

export interface Character {
  id: CharacterId
  name: string
  seed: SeedMove[]
}

export const CHARACTERS: Character[] = [
  { id: 'lily', name: 'リリー', seed: LILY_SEED },
  { id: 'alex', name: 'アレックス', seed: ALEX_SEED },
]

export const DEFAULT_CHARACTER_ID: CharacterId = 'lily'

const STORAGE_KEY = 'sf6-combo-character'

export const isCharacterId = (id: string | null): id is CharacterId =>
  CHARACTERS.some(c => c.id === id)

export const getCharacter = (id: string): Character =>
  CHARACTERS.find(c => c.id === id) ?? CHARACTERS[0]

// 前回選んでいたキャラを端末から読み込む(未保存や不明な値ならリリー)
export const loadCharacterId = (): CharacterId => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return isCharacterId(saved) ? saved : DEFAULT_CHARACTER_ID
  } catch {
    return DEFAULT_CHARACTER_ID
  }
}

export const saveCharacterId = (id: CharacterId) => {
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    // プライベートモードなどで保存できなくても動作は続ける
  }
}
