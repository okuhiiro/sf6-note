import Dexie, { type EntityTable } from 'dexie'

// ---- 選択肢の型 ----
export type Kind = 'combo' | 'link' | 'setplay'
// 当たり方(ヒットかガードか、ヒットならカウンターなど)
export type Contact = 'normal' | 'counter' | 'punishCounter' | 'guard'
export type Position = 'center' | 'nearCorner' | 'corner'
// 習得度 0: 未着手 / 1: 練習中 / 2: トレモ安定 / 3: 実戦投入
export type Mastery = 0 | 1 | 2 | 3
export type MoveCategory = 'normal' | 'unique' | 'special' | 'super' | 'throw' | 'system'

// ---- テーブルの型 ----
export interface Recipe {
    id: string
    characterId: string
    kind: Kind
    title: string
    starterMoveId?: string  // 始動技(Move の id)
    contacts: Contact[]     // 当たり方(複数可・最低1つ)。v4 までは hitState、v5 は contact(1つだけ)だった
    position: Position
    damage?: number
    advantageAfter?: number // 締め後の有利F
    meaty?: number          // 重なりF(セットプレイ用)
    notes: string
    isFavorite: boolean     // 未使用(お気に入り機能は削除した。古いデータとの互換のため項目は残す)
    inUse: boolean          // 未使用(実戦採用中は習得度の「実戦投入」で表す)
    mastery?: Mastery       // 習得度(未設定は 0: 未着手)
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

export interface Step {
    id: string
    recipeId: string
    parentId?: string       // 直前の手順(なければ先頭)
    order: number           // 同じ直前の手順を持つ中での順番(分岐の並び)
    moveId?: string
    altMoveIds?: string[]   // OR で使える技(例: 2LP OR 5LP)。続きは共通。表示は 2LP/5LP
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
export const db = new Dexie('sf6-note') as Dexie & {
    moves: EntityTable<Move, 'id'>
    recipes: EntityTable<Recipe, 'id'>
    steps: EntityTable<Step, 'id'>
    tags: EntityTable<Tag, 'id'>
    recipeTags: EntityTable<RecipeTag, 'id'>
}

// スキーマ。形を変えるときは version(2) を足し、必要なら .upgrade(...) で既存のデータを変換する
db.version(1).stores({
    recipes: 'id, characterId, kind, starterMoveId, *contacts, position, createdAt',
    moves: 'id, characterId, notation',
    steps: 'id, recipeId, [recipeId+order]',
    tags: 'id, &name',
    recipeTags: 'id, recipeId, tagId, &[recipeId+tagId]',
})

// 古い形のレシピを今の形にする(バックアップの読み込み用)。当たり方の値はそのまま移す
//   v4 まで: hitState(1つ) / v5: contact(1つ) → 今: contacts(配列)
// 今の形のレシピに通しても変わらない。contacts が空なら(不正なデータ)通常ヒットにする。
// 使わなくなった driveCost / saCost(Dゲージ・SA 消費)は取り除く
export type OldRecipe = Omit<Recipe, 'contacts'> & {
    contacts?: Contact[]; contact?: Contact; hitState?: Contact
    driveCost?: number; saCost?: number
}
export const upgradeRecipe = (r: OldRecipe): Recipe => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { hitState, contact, driveCost, saCost, ...rest } = r
    return { ...rest, contacts: rest.contacts?.length ? rest.contacts : [contact ?? hitState ?? 'normal'] }
}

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
