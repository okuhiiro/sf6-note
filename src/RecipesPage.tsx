import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { KIND_LABEL, HIT_LABEL, POSITION_LABEL } from './labels'
import RecipeForm from './RecipeForm'

export default function RecipesPage() {
    // 編集中のレシピの id(null なら新規登録モード)
    const [editingId, setEditingId] = useState<string | null>(null)

    const rows = useLiveQuery(async () => {
        const [recipes, steps, moves] = await Promise.all([
            db.recipes.orderBy('createdAt').reverse().toArray(),
            db.steps.toArray(),
            db.moves.toArray(),
        ])
        const moveMap = new Map(moves.map(m => [m.id, m]))

        return recipes.map(r => {
            const mySteps = steps
                .filter(s => s.recipeId === r.id)
                .sort((a, b) => a.order - b.order)
            return {
                recipe: r,
                steps: mySteps,
                route: mySteps
                    .map(s => {
                        const name = s.moveId ? moveMap.get(s.moveId)?.notation ?? '?' : '?'
                        return s.inputNote ? `${name}(${s.inputNote})` : name
                    })
                    .join(' > '),
            }
        })
    })

    const editing = rows?.find(x => x.recipe.id === editingId)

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

            <ul style={{ paddingLeft: 0, listStyle: 'none' }}>
                {rows?.map(({ recipe: r, route }) => (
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
                        {route && <div style={{ fontSize: 13 }}>{route}</div>}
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
