import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMoves, type Step } from './db'
import RecipeForm from './RecipeForm'
import RecipeFilter from './RecipeFilter'
import { emptyFilter, isFiltering, matchesFilter, type Filter } from './filter'
import { buildTree, toSegments } from './stepTree'
import RecipeRow from './RecipeRow'

export default function RecipesPage() {
    // 編集中のレシピの id(null なら新規登録モード)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [filter, setFilter] = useState<Filter>(emptyFilter)
    const moves = useLiveQuery(getMoves)

    const rows = useLiveQuery(async () => {
        const [recipes, steps] = await Promise.all([
            db.recipes.orderBy('createdAt').reverse().toArray(),
            db.steps.toArray(),
        ])

        return recipes.map(r => {
            const mySteps = steps
                .filter(s => s.recipeId === r.id)
                .sort((a, b) => a.order - b.order)
            return {
                recipe: r,
                steps: mySteps,
                tree: toSegments(buildTree(mySteps)),
            }
        })
    })

    const editing = rows?.find(x => x.recipe.id === editingId)

    // 手順の表示名(例: 2MP、メモ付きなら 2MP(目押し))
    const moveMap = new Map(moves?.map(m => [m.id, m]))
    const notationOf = (s: Step) => moveMap.get(s.moveId ?? '')?.notation ?? '?'
    const labelOf = (s: Step) => (s.inputNote ? `${notationOf(s)}(${s.inputNote})` : notationOf(s))

    // 登録済みレシピで使われている始動技だけを、技マスタの順番で
    const starterIds = new Set(rows?.map(x => x.recipe.starterMoveId))
    const starters = moves?.filter(m => starterIds.has(m.id)) ?? []

    // 条件に合うレシピだけ
    const visible = rows?.filter(x => matchesFilter(x.recipe, filter)) ?? []

    const startEdit = (id: string) => {
        setEditingId(id)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const remove = async (id: string) => {
        if (id === editingId) setEditingId(null)
        await db.transaction('rw', db.recipes, db.steps, async () => {
            await db.steps.where('recipeId').equals(id).delete()
            await db.recipes.delete(id)
        })
    }

    return (
        <section>
            {editing ? (
                <RecipeForm
                    key={editing.recipe.id}
                    editing={{ recipe: editing.recipe, steps: editing.steps }}
                    onDone={() => setEditingId(null)}
                />
            ) : (
                <RecipeForm key="new" />
            )}

            <RecipeFilter filter={filter} onChange={setFilter} starters={starters} />
            <div style={{ fontSize: 13, opacity: 0.8 }}>
                {isFiltering(filter) ? `${visible.length}件 / 全${rows?.length ?? 0}件` : `全${rows?.length ?? 0}件`}
            </div>

            <ul style={{ paddingLeft: 0, listStyle: 'none' }}>
                {visible.map(({ recipe: r, tree }) => (
                    <RecipeRow
                        key={r.id}
                        recipe={r}
                        tree={tree}
                        label={labelOf}
                        notation={notationOf}
                        editing={r.id === editingId}
                        onEdit={() => startEdit(r.id)}
                        onRemove={() => remove(r.id)}
                    />
                ))}
            </ul>
        </section>
    )
}
