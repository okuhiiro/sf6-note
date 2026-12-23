import { db, type Move, type Recipe, type Step, type Tag, type RecipeTag, type Tactic } from './db'
import { groupBy } from './util'

// ファイルの目印と形式のバージョン(データの形を変えたら上げる。違うバージョンのファイルは読み込めない)
const APP_ID = 'sf6-note'
const FORMAT_VERSION = 1

export type BackupData = {
    moves: Move[]
    recipes: Recipe[]
    steps: Step[]
    tags: Tag[]
    recipeTags: RecipeTag[]
    tactics: Tactic[]
}

type BackupFile = {
    app: typeof APP_ID
    formatVersion: number
    exportedAt: string
    data: BackupData
}

export type MergeCounts = {
    added: number   // 追加した数
    updated: number // ファイルのほうが新しく、上書きした数
    kept: number    // 手元のほうが新しく、そのままにした数
}

export type MergeResult = {
    recipes: MergeCounts
    tactics: MergeCounts
    addedMoves: number // 追加した技
}

const allTables = () => [db.moves, db.recipes, db.steps, db.tags, db.recipeTags, db.tactics]

// ---- 書き出し ----

// 今日の日付(YYYY-MM-DD、端末の時刻)
const today = () => {
    const d = new Date()
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const exportBackup = async () => {
    const [moves, recipes, steps, tags, recipeTags, tactics] = await Promise.all([
        db.moves.toArray(),
        db.recipes.toArray(),
        db.steps.toArray(),
        db.tags.toArray(),
        db.recipeTags.toArray(),
        db.tactics.toArray(),
    ])
    const file: BackupFile = {
        app: APP_ID,
        formatVersion: FORMAT_VERSION,
        exportedAt: new Date().toISOString(),
        data: { moves, recipes, steps, tags, recipeTags, tactics },
    }

    // ファイルを作ってダウンロードさせる
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sf6-note-${today()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)

    return { recipes: recipes.length, moves: moves.length, tactics: tactics.length }
}

// ---- 読み込み前のチェック ----

const isObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null

// 配列で、中身がすべて文字列の id を持っているか
const isRecordList = (v: unknown) =>
    Array.isArray(v) && v.every(x => isObject(x) && typeof x.id === 'string')

export const parseBackup = (text: string): BackupData => {
    let json: unknown
    try {
        json = JSON.parse(text)
    } catch {
        throw new Error('JSON として読み込めませんでした')
    }
    if (!isObject(json) || json.app !== APP_ID) {
        throw new Error('SF6 ノートの書き出しファイルではありません')
    }
    if (json.formatVersion !== FORMAT_VERSION) {
        throw new Error('ファイルの形式が、このアプリのものと違います。書き出した端末と、この端末のアプリを最新にして書き出し直してください')
    }
    const data = json.data
    const keys = ['moves', 'recipes', 'steps', 'tags', 'recipeTags', 'tactics']
    if (!isObject(data) || !keys.every(k => isRecordList(data[k]))) {
        throw new Error('ファイルの中身が正しくありません')
    }
    return data as unknown as BackupData
}

// ---- 置き換え: 全部消してファイルの内容を入れる ----

export const replaceAll = async (data: BackupData) => {
    await db.transaction('rw', allTables(), async () => {
        for (const table of allTables()) await table.clear()
        await db.moves.bulkAdd(data.moves)
        await db.recipes.bulkAdd(data.recipes)
        await db.steps.bulkAdd(data.steps)
        await db.tags.bulkAdd(data.tags)
        await db.recipeTags.bulkAdd(data.recipeTags)
        await db.tactics.bulkAdd(data.tactics)
    })
}

// ---- 全削除: すべてのテーブルを空にする ----

export const clearAll = async () => {
    await db.transaction('rw', allTables(), async () => {
        for (const table of allTables()) await table.clear()
    })
}

// ---- マージ: 新しいほうを残し、ないものを追加する ----

export const mergeBackup = async (data: BackupData): Promise<MergeResult> => {
    const result: MergeResult = {
        recipes: { added: 0, updated: 0, kept: 0 },
        tactics: { added: 0, updated: 0, kept: 0 },
        addedMoves: 0,
    }

    await db.transaction('rw', allTables(), async () => {
        // 1. 技: id が同じか、キャラと表記が同じなら同じ技とみなす
        //    (公式データを PC とスマホで別々に取り込むと id が違うため)
        const localMoves = await db.moves.toArray()
        const moveById = new Map(localMoves.map(m => [m.id, m]))
        const moveByNotation = new Map(localMoves.map(m => [`${m.characterId}:${m.notation}`, m]))
        const moveIdMap = new Map<string, string>() // ファイルの id → 手元の id

        for (const m of data.moves) {
            const local = moveById.get(m.id) ?? moveByNotation.get(`${m.characterId}:${m.notation}`)
            if (!local) {
                await db.moves.add(m)
                moveIdMap.set(m.id, m.id)
                result.addedMoves++
                continue
            }
            moveIdMap.set(m.id, local.id)
            if (m.updatedAt > local.updatedAt) {
                await db.moves.put({ ...m, id: local.id })
            }
        }

        // 2. タグ: 名前が同じか、id が同じなら同じタグとみなす
        const localTags = await db.tags.toArray()
        const tagIdMap = new Map<string, string>()
        for (const t of data.tags) {
            const local = localTags.find(x => x.name === t.name) ?? localTags.find(x => x.id === t.id)
            if (local) {
                tagIdMap.set(t.id, local.id)
            } else {
                await db.tags.add(t)
                tagIdMap.set(t.id, t.id)
            }
        }

        // 3. レシピ: 更新日時が新しいほうを残す。
        //    ファイルのほうを採用したら、そのレシピの手順とタグも入れ替える
        const mapId = (id: string) => moveIdMap.get(id) ?? id
        const stepsByRecipe = groupBy(data.steps, s => s.recipeId)
        const tagsByRecipe = groupBy(data.recipeTags, rt => rt.recipeId)

        for (const r of data.recipes) {
            const local = await db.recipes.get(r.id)
            if (local && local.updatedAt >= r.updatedAt) {
                result.recipes.kept++
                continue
            }

            await db.recipes.put(r)

            await db.steps.where('recipeId').equals(r.id).delete()
            await db.steps.bulkPut(
                (stepsByRecipe.get(r.id) ?? []).map(s => ({
                    ...s,
                    moveId: s.moveId && mapId(s.moveId),
                    altMoveIds: s.altMoveIds?.map(mapId),
                    keptStarterIds: s.keptStarterIds?.map(mapId),
                })),
            )

            await db.recipeTags.where('recipeId').equals(r.id).delete()
            await db.recipeTags.bulkPut(
                (tagsByRecipe.get(r.id) ?? []).map(rt => ({ ...rt, tagId: tagIdMap.get(rt.tagId) ?? rt.tagId })),
            )

            if (local) {
                result.recipes.updated++
            } else {
                result.recipes.added++
            }
        }

        // 4. 立ち回り: 更新日時が新しいほうを残す
        for (const t of data.tactics) {
            const local = await db.tactics.get(t.id)
            if (local && local.updatedAt >= t.updatedAt) {
                result.tactics.kept++
                continue
            }
            await db.tactics.put({ ...t, steps: t.steps.map(ids => ids.map(mapId)) })
            if (local) {
                result.tactics.updated++
            } else {
                result.tactics.added++
            }
        }
    })

    return result
}
