import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, CHARACTER_ID } from './db'

const emptyForm = { name: '', notation: '', startup: '', onHit: '', onBlock: '', damage: '' }
type Form = typeof emptyForm

// 空欄なら undefined、それ以外は数値に変換
const toNum = (s: string) => (s.trim() === '' ? undefined : Number(s))
// +3 / -2 / - の形で表示
const fmt = (n?: number) => (n === undefined ? '-' : n > 0 ? `+${n}` : `${n}`)

export default function MovesPage() {
    const [form, setForm] = useState<Form>(emptyForm)
    const moves = useLiveQuery(() =>
        db.moves.where('characterId').equals(CHARACTER_ID).sortBy('notation'),
    )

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
            <button onClick={add} style={{ marginTop: 8 }}>追加</button>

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