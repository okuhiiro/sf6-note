import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Recipe } from './db'

export default function App() {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<Recipe['kind']>('combo')
  const recipes = useLiveQuery(() => db.recipes.orderBy('createdAt').reverse().toArray())

  const add = async () => {
    if (!title.trim()) return
    await db.recipes.add({ title, kind, createdAt: Date.now() })
    setTitle('')
  }

  return (
    <main style={{ padding: 16, maxWidth: 480, margin: '0 auto' }}>
      <h1>SF6 コンボノート</h1>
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
            <button onClick={() => db.recipes.delete(r.id!)}>削除</button>
          </li>
        ))}
      </ul>
    </main>
  )
}