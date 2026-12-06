import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMoves, type Mastery, type Recipe, type Step, type Tag } from './db'
import RecipeForm from './RecipeForm'
import RecipeFilter from './RecipeFilter'
import { countFilters, emptyFilter, isFiltering, matchesFilter, type Filter } from './filter'
import { buildTree, toSegments } from './stepTree'
import RecipeRow from './RecipeRow'

// お気に入りと習得度の切り替え。端末間のマージで新しいほうが残るように更新日時も変える
const toggleFavorite = async (r: Recipe) => {
    await db.recipes.update(r.id, { isFavorite: !r.isFavorite, updatedAt: Date.now() })
}
const changeMastery = async (r: Recipe, mastery: Mastery) => {
    await db.recipes.update(r.id, { mastery, updatedAt: Date.now() })
}

export default function RecipesPage() {
    // 編集中のレシピの id(null なら新規登録モード)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [filter, setFilter] = useState<Filter>(emptyFilter)
    const [formOpen, setFormOpen] = useState(false)     // 新規登録のフォームを開いているか
    const [filterOpen, setFilterOpen] = useState(false) // 絞り込みの欄を開いているか
    const moves = useLiveQuery(getMoves)

    const rows = useLiveQuery(async () => {
        const [recipes, steps, recipeTags, tags] = await Promise.all([
            db.recipes.orderBy('createdAt').reverse().toArray(),
            db.steps.toArray(),
            db.recipeTags.toArray(),
            db.tags.toArray(),
        ])
        const tagById = new Map(tags.map(t => [t.id, t]))

        return recipes.map(r => {
            const mySteps = steps
                .filter(s => s.recipeId === r.id)
                .sort((a, b) => a.order - b.order)
            const myTags = recipeTags
                .filter(rt => rt.recipeId === r.id)
                .map(rt => tagById.get(rt.tagId))
                .filter((t): t is Tag => t !== undefined)
            return {
                recipe: r,
                steps: mySteps,
                tree: toSegments(buildTree(mySteps)),
                tags: myTags,
            }
        })
    })

    const editing = rows?.find(x => x.recipe.id === editingId)
    const activeFilters = countFilters(filter)

    // 手順の表示名(例: 2MP、メモ付きなら 2MP(目押し))
    const moveMap = new Map(moves?.map(m => [m.id, m]))
    const notationOf = (s: Step) => moveMap.get(s.moveId ?? '')?.notation ?? '?'
    const labelOf = (s: Step) => (s.inputNote ? `${notationOf(s)}(${s.inputNote})` : notationOf(s))

    // 登録済みレシピで使われている始動技だけを、技マスタの順番で
    const starterIds = new Set(rows?.map(x => x.recipe.starterMoveId))
    const starters = moves?.filter(m => starterIds.has(m.id)) ?? []

    // どこかのレシピに付いているタグだけを、名前順で(絞り込みの候補)
    const usedTags = [...new Map(rows?.flatMap(x => x.tags).map(t => [t.id, t])).values()]
        .sort((a, b) => a.name.localeCompare(b.name, 'ja'))

    // 条件に合うレシピだけ。お気に入りを上に(それ以外の並びは変えない)
    const visible = (rows?.filter(x => matchesFilter(x.recipe, filter, x.tags.map(t => t.id))) ?? [])
        .sort((a, b) => Number(b.recipe.isFavorite) - Number(a.recipe.isFavorite))

    const startEdit = (id: string) => {
        setEditingId(id)
        setFormOpen(false) // 新規登録のフォームは閉じて、編集だけを開く
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const remove = async (id: string) => {
        if (id === editingId) setEditingId(null)
        await db.transaction('rw', db.recipes, db.steps, db.recipeTags, async () => {
            await db.steps.where('recipeId').equals(id).delete()
            await db.recipeTags.where('recipeId').equals(id).delete()
            await db.recipes.delete(id)
        })
    }

    return (
        <section>
            {/* 上のボタン: 新規登録と絞り込みの開閉。フォームや絞り込みは押したときだけ開く。
                新規登録のフォームを開いている間は絞り込みを、絞り込みの欄を開いている間は新規登録のボタンを出さない */}
            {!formOpen && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                    {!editing && !filterOpen && (
                        <button onClick={() => setFormOpen(true)} style={{ fontWeight: 700 }}>＋ 新しいレシピ</button>
                    )}
                    <button onClick={() => setFilterOpen(!filterOpen)} aria-expanded={filterOpen}>
                        絞り込み{activeFilters > 0 && `(${activeFilters})`} {filterOpen ? '▲' : '▼'}
                    </button>
                    {activeFilters > 0 && <button onClick={() => setFilter(emptyFilter)}>クリア</button>}
                </div>
            )}

            {!formOpen && filterOpen && (
                <RecipeFilter filter={filter} onChange={setFilter} starters={starters} tags={usedTags} />
            )}

            {editing ? (
                <RecipeForm
                    key={editing.recipe.id}
                    editing={{ recipe: editing.recipe, steps: editing.steps, tagIds: editing.tags.map(t => t.id) }}
                    onDone={() => setEditingId(null)}
                />
            ) : formOpen && (
                <RecipeForm key="new" onDone={() => setFormOpen(false)} />
            )}

            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 8 }}>
                {isFiltering(filter) ? `${visible.length}件 / 全${rows?.length ?? 0}件` : `全${rows?.length ?? 0}件`}
            </div>

            <ul style={{ paddingLeft: 0, listStyle: 'none' }}>
                {visible.map(({ recipe: r, tree, tags }) => (
                    <RecipeRow
                        key={r.id}
                        recipe={r}
                        tree={tree}
                        tagNames={tags.map(t => t.name)}
                        label={labelOf}
                        notation={notationOf}
                        editing={r.id === editingId}
                        onEdit={() => startEdit(r.id)}
                        onRemove={() => remove(r.id)}
                        onToggleFavorite={() => toggleFavorite(r)}
                        onChangeMastery={m => changeMastery(r, m)}
                    />
                ))}
            </ul>
        </section>
    )
}
