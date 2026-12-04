import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, CHARACTER_ID } from './db'

import { LILY_SEED } from './seed/lilyMoves'

const emptyForm = { name: '', notation: '', startup: '', onHit: '', onBlock: '', damage: '' }
type Form = typeof emptyForm

// 空欄なら undefined、それ以外は数値に変換
const toNum = (s: string) => (s.trim() === '' ? undefined : Number(s))
// +3 / -2 / - の形で表示
const fmt = (n?: number) => (n === undefined ? '-' : n > 0 ? `+${n}` : `${n}`)

export default function MovesPage() {
    const [form, setForm] = useState<Form>(emptyForm)
    const moves = useLiveQuery(async () => {
        const list = await db.moves.where('characterId').equals(CHARACTER_ID).toArray()
        return list.sort(
            (a, b) =>
                (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity) || a.createdAt - b.createdAt,
        )
    })

    const set = (key: keyof Form) => (e: ChangeEvent<HTMLInputElement>) =>
        setForm({ ...form, [key]: e.target.value })

    const add = async () => {
        if (!form.name.trim() || !form.notation.trim()) return
        const now = Date.now()
        await db.moves.add({
            id: newId(),
            characterId: CHARACTER_ID,
            name: form.name.trim(),
            notation: form.notation.trim(),
            startup: toNum(form.startup),
            onHit: toNum(form.onHit),
            onBlock: toNum(form.onBlock),
            damage: toNum(form.damage),
            createdAt: now,
            updatedAt: now,
        })
        setForm(emptyForm)
    }

    const importNormals = async () => {
        const existing = await db.moves.where('characterId').equals(CHARACTER_ID).toArray()
        const byNotation = new Map(existing.map(m => [m.notation, m]))
        const now = Date.now()
        let added = 0

        await db.transaction('rw', db.moves, async () => {
            for (const [i, m] of LILY_SEED.entries()) {
                const found = byNotation.get(m.notation)
                if (found) {
                    // すでにある技は、表示順だけ更新
                    await db.moves.update(found.id, { sortOrder: i + 1, updatedAt: now })
                } else {
                    await db.moves.add({
                        ...m,
                        sortOrder: i + 1,
                        id: newId(),
                        characterId: CHARACTER_ID,
                        createdAt: now,
                        updatedAt: now,
                    })
                    added++
                }
            }
        })

        alert(`${added}件追加し、並び順を公式に合わせました`)
    }

    return (
        <section>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input value={form.notation} onChange={set('notation')} placeholder="表記(例: 2MP)" />
                <input value={form.name} onChange={set('name')} placeholder="技名(例: しゃがみ中P)" />
                <input type="number" value={form.startup} onChange={set('startup')} placeholder="発生F" />
                <input type="number" value={form.damage} onChange={set('damage')} placeholder="ダメージ" />
                <input type="number" value={form.onHit} onChange={set('onHit')} placeholder="ヒット時F" />
                <input type="number" value={form.onBlock} onChange={set('onBlock')} placeholder="ガード時F" />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button onClick={add}>追加</button>
                <button onClick={importNormals}>公式の通常技を取り込む</button>
            </div>

            <table style={{ width: '100%', marginTop: 16, borderCollapse: 'collapse' }}>
                <thead>
                    <tr>
                        <th>表記</th><th>技名</th><th>発生</th><th>ヒット</th><th>ガード</th><th>ダメ</th><th></th>
                    </tr>
                </thead>
                <tbody>
                    {moves?.map(m => (
                        <tr key={m.id}>
                            <td>{m.notation}</td>
                            <td>{m.name}</td>
                            <td>{m.startup ?? '-'}</td>
                            <td>{fmt(m.onHit)}</td>
                            <td>{fmt(m.onBlock)}</td>
                            <td>{m.damage ?? '-'}</td>
                            <td><button onClick={() => db.moves.delete(m.id)}>削除</button></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    )
}