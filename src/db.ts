import Dexie, { type EntityTable } from 'dexie'
import { linearToTree } from './stepTree'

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

// 古い形のレシピを今の形にする。当たり方の値はそのまま移す
//   v4 まで: hitState(1つ) / v5: contact(1つ) → 今: contacts(配列)
// 今の形のレシピに通しても変わらない。contacts が空なら(不正なデータ)通常ヒットにする
export type OldRecipe = Omit<Recipe, 'contacts'> & { contacts?: Contact[]; contact?: Contact; hitState?: Contact }
export const upgradeRecipe = (r: OldRecipe): Recipe => {
    const { hitState, contact, ...rest } = r
    return { ...rest, contacts: rest.contacts?.length ? rest.contacts : [contact ?? hitState ?? 'normal'] }
}

// ---- データベース ----
export type AppDb = Dexie & {
    moves: EntityTable<Move, 'id'>
    recipes: EntityTable<Recipe, 'id'>
    steps: EntityTable<Step, 'id'>
    tags: EntityTable<Tag, 'id'>
    recipeTags: EntityTable<RecipeTag, 'id'>
}

export const DB_NAME = 'sf6-note'
// アプリ名を変える前の DB の名前。中身は legacyMigration.ts で DB_NAME のほうへ移す
export const LEGACY_DB_NAME = 'sf6-combo'

// 同じ定義で、名前だけ違う DB を作る(旧名の DB も、同じ手順で今の形まで上げて読むため)
export const defineDb = (name: string): AppDb => {
    const d = new Dexie(name) as AppDb

    // v1: 雛形(連番ID)
    d.version(1).stores({
        recipes: '++id, kind, createdAt',
    })

    // v2: 連番IDのテーブルを削除
    d.version(2).stores({
        recipes: null,
    })

    // v3: UUID で作り直し + テーブル追加
    d.version(3).stores({
        recipes: 'id, characterId, kind, starterMoveId, hitState, position, createdAt',
        moves: 'id, characterId, notation',
        steps: 'id, recipeId, [recipeId+order]',
        tags: 'id, &name',
        recipeTags: 'id, recipeId, tagId, &[recipeId+tagId]',
    })

    // v4: 手順を分岐できる木構造に(parentId を追加)。既存の手順は一本道に変換
    d.version(4).stores({}).upgrade(async tx => {
        const steps = (await tx.table('steps').toArray()) as Step[]
        await tx.table('steps').bulkPut(linearToTree(steps))
    })

    // v5: レシピの hitState を contact(当たり方)に名前を変える(ガードも入るため)。
    // 値の移し替えは v6 でまとめて行う(v4 の端末は v5 → v6 の順に進む)
    d.version(5).stores({
        recipes: 'id, characterId, kind, starterMoveId, contact, position, createdAt',
    })

    // v6: 当たり方を複数選べるように contact(1つ)を contacts(配列)にする。値はそのまま移す
    d.version(6).stores({
        recipes: 'id, characterId, kind, starterMoveId, *contacts, position, createdAt',
    }).upgrade(async tx => {
        const recipes = (await tx.table('recipes').toArray()) as OldRecipe[]
        await tx.table('recipes').bulkPut(recipes.map(upgradeRecipe))
    })

    return d
}

export const db = defineDb(DB_NAME)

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
