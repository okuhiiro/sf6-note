import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, CHARACTER_ID, type Recipe } from './db'

export default function RecipesPage() {
    const [title, setTitle] = useState('')
    const [kind, setKind] = useState<Recipe['kind']>('combo')
    const recipes = useLiveQuery(() => db.recipes.orderBy('createdAt').reverse().toArray())

    const add = async () => {
        if (!title.trim()) return
        const now = Date.now()
        await db.recipes.add({
            id: newId(),
            characterId: CHARACTER_ID,
            kind,
            title,
            hitState: 'normal',
            position: 'center',
            driveCost: 0,
            saCost: 0,
            notes: '',
            isFavorite: false,
            inUse: false,
            createdAt: now,
            updatedAt: now,
        })
        setTitle('')
    }

    return (
        <section>
            <div style={{ display: 'flex', gap: 8 }}>
                <select value={kind} onChange={e => setKind(e.target.value as Recipe['kind'])}>
                    <option value="combo">コンボ</option>
                    <option value="link">連携</option>
                    <option value="setplay">セットプレイ</option>
                </select>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="例: 2MP > 2MP > 236HP" />
                <button onClick={add}>追加</button>
            </div>
            <ul>
                {recipes?.map(r => (
                    <li key={r.id}>[{r.kind}] {r.title}
                        <button onClick={() => db.recipes.delete(r.id)}>削除</button>
                    </li>
                ))}
            </ul>
        </section>
    )
}