import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMoves, type Mastery, type Recipe, type Step, type Tag } from './db'
import type { CharacterId } from './characters'
import RecipeForm from './RecipeForm'
import RecipeFilter from './RecipeFilter'
import { emptyFilter, isFiltering, matchesFilter, type Filter } from './filter'
import {
    buildTree, isNoteOnly, recipeStarterIds, refName, routeText, sortByStarter, stepNotation, toSegments,
} from './stepTree'
import { groupBy } from './util'
import RecipeRow from './RecipeRow'

// 習得度の切り替え。端末間のマージで新しいほうが残るように更新日時も変える
const changeMastery = async (r: Recipe, mastery: Mastery) => {
    await db.recipes.update(r.id, { mastery, updatedAt: Date.now() })
}

// ピンの付け外し。更新日時は変えない(ピンを押しただけで、端末間のマージで他の端末の編集を上書きしないように)
const togglePin = async (r: Recipe) => {
    await db.recipes.update(r.id, { pinned: !r.pinned })
}

// 一覧の並び順。rows は作成日時の新しい順で渡ってくる
//   newest: そのまま(新しい順)
//   starter: 始動技(先頭の手順の技)の、技マスタの順。同じ始動技の中は新しい順
type SortBy = 'newest' | 'starter'
const SORT_LABEL: Record<SortBy, string> = { newest: '新しい順', starter: '始動技順' }

// 並び順は端末に覚えておく(未保存や不明な値なら新しい順)
const SORT_STORAGE_KEY = 'sf6-note-recipe-sort'
const isSortBy = (v: unknown): v is SortBy => typeof v === 'string' && v in SORT_LABEL

const loadSortBy = (): SortBy => {
    try {
        const saved = localStorage.getItem(SORT_STORAGE_KEY)
        return isSortBy(saved) ? saved : 'newest'
    } catch {
        return 'newest'
    }
}

const saveSortBy = (sortBy: SortBy) => {
    try {
        localStorage.setItem(SORT_STORAGE_KEY, sortBy)
    } catch {
        // プライベートモードなどで保存できなくても動作は続ける
    }
}

export default function RecipesPage({ characterId }: { characterId: CharacterId }) {
    // 編集中のレシピの id(null なら新規登録モード)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [filter, setFilter] = useState<Filter>(emptyFilter)
    const [sortBy, setSortBy] = useState<SortBy>(loadSortBy)
    const changeSortBy = (v: SortBy) => {
        setSortBy(v)
        saveSortBy(v)
    }
    const [formOpen, setFormOpen] = useState(false)     // 新規登録のフォームを開いているか
    const [filterOpen, setFilterOpen] = useState(false) // 絞り込みの欄を開いているか
    const moves = useLiveQuery(() => getMoves(characterId), [characterId])

    const rows = useLiveQuery(async () => {
        const [rawRecipes, steps, recipeTags, tags] = await Promise.all([
            db.recipes.where('characterId').equals(characterId).toArray(),
            db.steps.toArray(),
            db.recipeTags.toArray(),
            db.tags.toArray(),
        ])
        const recipes = rawRecipes.sort((a, b) => b.createdAt - a.createdAt)
        const tagById = new Map(tags.map(t => [t.id, t]))
        const stepsByRecipe = groupBy(steps, s => s.recipeId)

        return recipes.map(r => {
            const mySteps = [...(stepsByRecipe.get(r.id) ?? [])].sort((a, b) => a.order - b.order)
            const myTags = recipeTags
                .filter(rt => rt.recipeId === r.id)
                .map(rt => tagById.get(rt.tagId))
                .filter((t): t is Tag => t !== undefined)
            const tree = toSegments(buildTree(mySteps))
            return {
                recipe: r,
                steps: mySteps,
                tree,
                tags: myTags,
                // 始動技として使える技(先頭の手順の技。参照なら参照先の始動技)
                starterIds: recipeStarterIds(r.id, stepsByRecipe),
            }
        })
    })

    const editing = rows?.find(x => x.recipe.id === editingId)

    // 手順の表示(例: 2MP、OR の技があれば 2LP OR 5LP、メモ付きなら 2MP(目押し))。
    // 技のない手順は、メモの文字だけを標準の太さで出す(技の表記は太字なので見分けられる)。
    // 他のレシピを参照する手順の枠は RecipeRoute で出す
    const moveMap = new Map(moves?.map(m => [m.id, m]))
    const refs = new Map(rows?.map(x => [x.recipe.id, {
        name: refName(x.starterIds, moveMap, x.recipe.title),
        title: x.recipe.title,
        notes: x.recipe.notes,
        tree: x.tree,
    }]))
    const recipeNames = new Map([...refs].map(([id, ref]) => [id, ref.name]))
    const startersByRecipe = new Map(rows?.map(x => [x.recipe.id, x.starterIds]))
    const notationOf = (s: Step) => stepNotation(s, moveMap, recipeNames, startersByRecipe.get(s.recipeId) ?? [])
    const labelOf = (s: Step) => isNoteOnly(s) ? (
        <span style={{ fontSize: 13, opacity: 0.9, fontWeight: 400, whiteSpace: 'pre-wrap' }}>{notationOf(s)}</span>
    ) : (
        <>
            <span style={{ fontWeight: 700 }}>{notationOf(s)}</span>
            {s.inputNote && (
                <span style={{ fontSize: 13, opacity: 0.7, marginLeft: 4, fontWeight: 400 }}>
                    ({s.inputNote})
                </span>
            )}
        </>
    )

    // 登録済みレシピで使われている始動技(OR の技も含む)だけを、技マスタの順番で
    const starterIds = new Set(rows?.flatMap(x => x.starterIds))
    const starters = moves?.filter(m => starterIds.has(m.id)) ?? []

    // どこかのレシピに付いているタグだけを、名前順で(絞り込みの候補)
    const usedTags = [...new Map(rows?.flatMap(x => x.tags).map(t => [t.id, t])).values()]
        .sort((a, b) => a.name.localeCompare(b.name, 'ja'))

    // 条件に合うレシピだけ
    const filtered = rows?.filter(x =>
        matchesFilter(x.recipe, filter, { tagIds: x.tags.map(t => t.id), starterIds: x.starterIds })) ?? []

    // 始動技順なら並べ替える(同じ始動技の中は新しい順のまま)
    const visible = sortBy === 'starter' ? sortByStarter(filtered, x => x.starterIds, moves ?? []) : filtered

    const startEdit = (id: string) => {
        setEditingId(id)
        setFormOpen(false) // 新規登録のフォームと絞り込みの欄は閉じて、編集だけを開く
        setFilterOpen(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    // 削除。元に戻せないので、押したときに確認する。
    // 他のレシピの手順から参照されているときは、その手順を、削除するレシピの内容を書いたメモに置き換える。
    // 入力中の手順までは置き換えられないので、フォームを開いている間は削除できない
    const remove = async (r: Recipe) => {
        const id = r.id
        const users = rows?.filter(x => x.recipe.id !== id && x.steps.some(s => s.refRecipeId === id)) ?? []
        const usedMessage = users.length === 0 ? '' : [
            `\n\nこのレシピは、次の${users.length}件のレシピの手順で使われています。`,
            ...users.map(x => `・${x.recipe.title}`),
            '使っている手順は、今の内容を書いたメモに置き換わります。\n\n',
        ].join('\n')
        if (!window.confirm(`レシピ「${r.title || '(タイトルなし)'}」を削除します。元に戻せません。${usedMessage}よろしいですか?`)) return

        // 置き換えるメモ: タイトルと手順(タイトルが手順そのものなら、手順だけ)
        const removed = rows?.find(x => x.recipe.id === id)
        const tree = removed?.tree ?? []
        const route = routeText(tree, s => {
            const text = notationOf(s)
            return s.inputNote && !isNoteOnly(s) ? `${text}(${s.inputNote})` : text
        })
        const memo = r.title && r.title !== routeText(tree, notationOf) ? `${r.title}: ${route}` : route

        await db.transaction('rw', db.recipes, db.steps, db.recipeTags, async () => {
            for (const x of users) {
                for (const s of x.steps.filter(s => s.refRecipeId === id)) {
                    await db.steps.update(s.id, {
                        refRecipeId: undefined,
                        keptStarterIds: removed?.starterIds, // 先頭の手順なら、始動技として使い続ける
                        inputNote: s.inputNote ? `${memo}(${s.inputNote})` : memo,
                    })
                }
                // 端末間のマージで残るように、更新日時も変える
                await db.recipes.update(x.recipe.id, { updatedAt: Date.now() })
            }
            await db.steps.where('recipeId').equals(id).delete()
            await db.recipeTags.where('recipeId').equals(id).delete()
            await db.recipes.delete(id)
        })
    }

    return (
        <section>
            {/* 上のボタン: 新規登録と絞り込みの開閉。フォームや絞り込みは押したときだけ開く。
                新規登録と絞り込みのボタンは「＋」で開き、開いている間は「－」になって、押すと閉じる。
                新規登録のフォームを開いている間は、絞り込みとクリアのボタンを押せなくする。
                絞り込みの欄を開いている間は、新規登録のボタンを押せなくする。
                レシピの編集中は、3つとも押せなくする */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                <button onClick={() => setFormOpen(!formOpen)} aria-expanded={formOpen} disabled={filterOpen || !!editing}
                    style={{ fontWeight: 700 }}>
                    {formOpen ? '－' : '＋'} 新しいレシピ
                </button>
                <button onClick={() => setFilterOpen(!filterOpen)} aria-expanded={filterOpen} disabled={formOpen || !!editing}>
                    {filterOpen ? '－' : '＋'} 絞り込み
                </button>
                {isFiltering(filter) && (
                    <button onClick={() => setFilter(emptyFilter)} disabled={formOpen || !!editing}>クリア</button>
                )}
            </div>

            {!formOpen && filterOpen && (
                <RecipeFilter filter={filter} onChange={setFilter} starters={starters} tags={usedTags} />
            )}

            {editing ? (
                <RecipeForm
                    key={editing.recipe.id}
                    characterId={characterId}
                    sortByStarterMove={sortBy === 'starter'}
                    editing={{ recipe: editing.recipe, steps: editing.steps, tagIds: editing.tags.map(t => t.id) }}
                    onDone={() => setEditingId(null)}
                />
            ) : formOpen && (
                <RecipeForm key="new" characterId={characterId} sortByStarterMove={sortBy === 'starter'} />
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 13, marginTop: 8 }}>
                <span style={{ opacity: 0.8 }}>
                    {isFiltering(filter) ? `${visible.length}件 / 全${rows?.length ?? 0}件` : `全${rows?.length ?? 0}件`}
                </span>
                <select value={sortBy} onChange={e => changeSortBy(e.target.value as SortBy)} aria-label="並び順">
                    {Object.entries(SORT_LABEL).map(([v, l]) => <option key={v} value={v}>並び順: {l}</option>)}
                </select>
            </div>

            <ul style={{ paddingLeft: 0, listStyle: 'none' }}>
                {visible.map(({ recipe: r, tree, tags }) => (
                    <RecipeRow
                        key={r.id}
                        recipe={r}
                        tree={tree}
                        tagNames={tags.map(t => t.name)}
                        label={labelOf}
                        refs={refs}
                        editing={r.id === editingId}
                        removable={!formOpen && !editing}
                        onEdit={() => startEdit(r.id)}
                        onRemove={() => remove(r)}
                        onChangeMastery={m => changeMastery(r, m)}
                        onTogglePin={() => togglePin(r)}
                    />
                ))}
            </ul>
        </section>
    )
}
