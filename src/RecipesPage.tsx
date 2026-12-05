import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMoves, type Step } from './db'
import { KIND_LABEL, HIT_LABEL, POSITION_LABEL } from './labels'
import RecipeForm from './RecipeForm'
import RecipeFilter from './RecipeFilter'
import { emptyFilter, isFiltering, matchesFilter, type Filter } from './filter'
import { buildTree, toSegments } from './stepTree'
import RouteView from './RouteView'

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

    // 手順の表示名(例: 2MP(目押し))
    const moveMap = new Map(moves?.map(m => [m.id, m]))
    const labelOf = (s: Step) => {
        const name = moveMap.get(s.moveId ?? '')?.notation ?? '?'
        return s.inputNote ? `${name}(${s.inputNote})` : name
    }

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
                    <li key={r.id} style={{
                        padding: '8px 0',
                        borderBottom: '1px solid #8884',
                        opacity: r.id === editingId ? 0.5 : 1,
                    }}>
                        <div>
                            <strong>{r.title}</strong>
                            <button onClick={() => startEdit(r.id)} style={{ marginLeft: 8 }}>編集</button>
                            <button onClick={() => remove(r.id)} style={{ marginLeft: 4 }}>削除</button>
                        </div>
                        <div style={{ fontSize: 13, opacity: 0.8 }}>
                            {KIND_LABEL[r.kind]} / {HIT_LABEL[r.hitState]} / {POSITION_LABEL[r.position]}
                            {' '}/ D{r.driveCost} SA{r.saCost}
                            {r.damage !== undefined && ` / ${r.damage}ダメ`}
                        </div>
                        {tree.length > 0 && (
                            <div style={{ fontSize: 13 }}>
                                <RouteView segments={tree} label={labelOf} />
                            </div>
                        )}
                        {r.notes && (
                            <div style={{ fontSize: 13, whiteSpace: 'pre-wrap', marginTop: 4, opacity: 0.9 }}>
                                {r.notes}
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    )
}
