import Dexie, { type EntityTable } from 'dexie'

// ---- 選択肢の型 ----
export type Kind = 'combo' | 'link' | 'setplay'
// 当たり方(ヒットかガードか、ヒットならカウンターなど)
export type Contact = 'normal' | 'counter' | 'punishCounter' | 'guard'
export type Position = 'center' | 'nearCorner' | 'corner'
// 習得度 0: 未着手 / 1: 練習中 / 2: トレモ安定 / 3: 実戦投入
export type Mastery = 0 | 1 | 2 | 3
export type MoveCategory = 'normal' | 'unique' | 'special' | 'super' | 'throw' | 'system'
// 立ち回りでの技の用途
export type Purpose = 'sashi' | 'oki' | 'whiffPunish' | 'antiAir'

// ---- テーブルの型 ----
export interface Recipe {
    id: string
    characterId: string
    kind: Kind
    title: string
    contacts: Contact[]     // 当たり方(複数可・最低1つ)
    position: Position
    damage?: number
    advantageAfter?: number // 締め後の有利F
    meaty?: number          // 重なりF(セットプレイ用)
    notes: string
    mastery: Mastery        // 習得度
    pinned?: boolean        // ピン(絞り込みで、ピン付きだけを出せる)
    createdAt: number
    updatedAt: number
}

export interface Move {
    id: string
    characterId: string
    name: string          // 技名(例: しゃがみ中P)
    alias?: string        // 通称(簡略表示。例: 中足、大足)
    notation: string      // 表記(例: 2MP)
    category?: MoveCategory // 分類(通常技・必殺技など)。手順の技選びのタブに使う
    startup?: number      // 発生F
    active?: number       // 持続F
    recovery?: number     // 硬直F
    onHit?: number        // ヒット時の有利F
    onBlock?: number      // ガード時の有利F
    damage?: number
    sortOrder?: number    // 表示順(公式の並び)
    cancel?: string       // 公式のキャンセル欄(C / SA / SA2 / SA3 / ※)
    officialNotes?: string // 公式の備考(取り込みのたびに最新に更新)
    notes?: string        // 自分のメモ
    driveDelta?: number   // Dゲージの増減
    createdAt: number
    updatedAt: number
}

// 立ち回りでの技の使い方(技を順につなげた連携で、各手順に OR で使える技を複数・用途も複数選べる)
export interface Tactic {
    id: string
    characterId: string
    steps: string[][]     // 技の手順(最低1つ)。1つの手順は、技マスタの技(Move の id)の OR(先頭が本命)
    purposes: Purpose[]   // 用途(複数可・最低1つ)
    notes: string         // 使いどころ・注意点
    createdAt: number
    updatedAt: number
}

export interface Step {
    id: string
    recipeId: string
    parentId?: string       // 直前の手順(なければ先頭)
    order: number           // 同じ直前の手順を持つ中での順番(分岐の並び)
    moveId?: string
    altMoveIds?: string[]   // OR で使える技(例: 2LP OR 5LP)。続きは共通。表示は 2LP/5LP
    refRecipeId?: string    // 参照するレシピ(同じキャラ)。この手順は技を持たず、そのレシピの手順を指す
    keptStarterIds?: string[] // 参照先が削除されてメモに置き換わった手順の、参照先の始動技(Move の id)
    inputNote: string      // 入力メモ(例: 目押し、ディレイ)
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
export const db = new Dexie('sf6-note') as Dexie & {
    moves: EntityTable<Move, 'id'>
    recipes: EntityTable<Recipe, 'id'>
    steps: EntityTable<Step, 'id'>
    tags: EntityTable<Tag, 'id'>
    recipeTags: EntityTable<RecipeTag, 'id'>
    tactics: EntityTable<Tactic, 'id'>
}

// スキーマ。後方互換は持たない: 形を変えるときは、ここを直接書き換えて番号を1つ上げる(データの変換は書かない)
db.version(8).stores({
    recipes: 'id, characterId, kind, *contacts, position, createdAt',
    moves: 'id, characterId, notation',
    steps: 'id, recipeId, [recipeId+order]',
    tags: 'id, &name',
    recipeTags: 'id, recipeId, tagId, &[recipeId+tagId]',
    tactics: 'id, characterId, *purposes',
})

export const newId = () => crypto.randomUUID()

// 表示用の表記(通称があれば通称、なければ表記)
export const moveNotation = (m: Pick<Move, 'notation' | 'alias'>) => m.alias || m.notation

// 技マスタを指定キャラの公式の順番(表示順)で取得。表示順なしの技は後ろに登録順
export const getMoves = async (characterId: string) => {
  const list = await db.moves.where('characterId').equals(characterId).toArray()
  return list.sort(
    (a, b) => (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity) || a.createdAt - b.createdAt,
  )
}
