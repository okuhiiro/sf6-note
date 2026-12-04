import Dexie, { type EntityTable } from 'dexie'

// ---- 選択肢の型 ----
export type Kind = 'combo' | 'link' | 'setplay'
export type HitState = 'normal' | 'counter' | 'punishCounter'
export type Position = 'center' | 'nearCorner' | 'corner'

// ---- テーブルの型 ----
export interface Recipe {
    id: string
    characterId: string
    kind: Kind
    title: string
    starterMoveId?: string  // 始動技(Move の id)
    hitState: HitState
    position: Position
    driveCost: number       // Dゲージ消費(本)
    saCost: number          // SAゲージ消費(本)
    damage?: number
    advantageAfter?: number // 締め後の有利F
    meaty?: number          // 重なりF(セットプレイ用)
    notes: string
    isFavorite: boolean
    inUse: boolean          // 実戦採用中
    createdAt: number
    updatedAt: number
}

export interface Move {
    id: string
    characterId: string
    name: string          // 技名(例: しゃがみ中P)
    notation: string      // 表記(例: 2MP)
    startup?: number      // 発生F
    active?: number       // 持続F
    recovery?: number     // 硬直F
    onHit?: number        // ヒット時の有利F
    onBlock?: number      // ガード時の有利F
    damage?: number
    sortOrder?: number    // 表示順(公式の並び)
    driveDelta?: number   // Dゲージの増減
    createdAt: number
    updatedAt: number
}

export interface Step {
    id: string
    recipeId: string
    order: number           // 何番目の手順か
    moveId?: string
    inputNote: string       // 入力メモ(例: 目押し、ディレイ)
    gapFrames?: number      // 連携の隙間F
}

export interface Tag {
    id: string
    name: string
}

export interface RecipeTag {
    id: string
    recipeId: string
    tagId: string
}

// ---- データベース ----
export const db = new Dexie('sf6-combo') as Dexie & {
    moves: EntityTable<Move, 'id'>
    recipes: EntityTable<Recipe, 'id'>
    steps: EntityTable<Step, 'id'>
    tags: EntityTable<Tag, 'id'>
    recipeTags: EntityTable<RecipeTag, 'id'>
}

// v1: 雛形(連番ID)
db.version(1).stores({
    recipes: '++id, kind, createdAt',
})

// v2: 連番IDのテーブルを削除
db.version(2).stores({
    recipes: null,
})

// v3: UUID で作り直し + テーブル追加
db.version(3).stores({
    recipes: 'id, characterId, kind, starterMoveId, hitState, position, createdAt',
    moves: 'id, characterId, notation',
    steps: 'id, recipeId, [recipeId+order]',
    tags: 'id, &name',
    recipeTags: 'id, recipeId, tagId, &[recipeId+tagId]',
})

export const newId = () => crypto.randomUUID()
export const CHARACTER_ID = 'lily'

// 技マスタを公式の順番(表示順)で取得。表示順なしの技は後ろに登録順
export const getMoves = async () => {
  const list = await db.moves.where('characterId').equals(CHARACTER_ID).toArray()
  return list.sort(
    (a, b) => (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity) || a.createdAt - b.createdAt,
  )
}
