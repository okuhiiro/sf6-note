import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, CHARACTER_ID, getMoves, type Move } from './db'

import { LILY_SEED } from './seed/lilyMoves'

const emptyForm = { name: '', notation: '', startup: '', onHit: '', onBlock: '', damage: '' }
type Form = typeof emptyForm

// 空欄なら undefined、それ以外は数値に変換
const toNum = (s: string) => (s.trim() === '' ? undefined : Number(s))
// +3 / -2 の形で表示
const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`)

// 入力欄を画面幅に収める(グリッドの中で縮めるようにする)
const inputStyle = { width: '100%', minWidth: 0, boxSizing: 'border-box' as const }

// カード2行目のフレーム表示。入力されている項目だけ並べる
const frameText = (m: Move) =>
    [
        m.startup !== undefined && `発生 ${m.startup}`,
        m.active !== undefined && `持続 ${m.active}`,
        m.recovery !== undefined && `硬直 ${m.recovery}`,
        m.onHit !== undefined && `ヒット ${fmt(m.onHit)}`,
        m.onBlock !== undefined && `ガード ${fmt(m.onBlock)}`,
        m.damage !== undefined && `${m.damage}ダメ`,
    ]
        .filter(Boolean)
        .join(' / ') || 'フレーム未入力'

export default function MovesPage() {
    const [form, setForm] = useState<Form>(emptyForm)
    const moves = useLiveQuery(getMoves)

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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                <input value={form.notation} onChange={set('notation')} placeholder="表記(例: 2MP)" style={inputStyle} />
                <input value={form.name} onChange={set('name')} placeholder="技名(例: しゃがみ中P)" style={inputStyle} />
                <input type="number" value={form.startup} onChange={set('startup')} placeholder="発生F" style={inputStyle} />
                <input type="number" value={form.damage} onChange={set('damage')} placeholder="ダメージ" style={inputStyle} />
                <input type="number" value={form.onHit} onChange={set('onHit')} placeholder="ヒット時F" style={inputStyle} />
                <input type="number" value={form.onBlock} onChange={set('onBlock')} placeholder="ガード時F" style={inputStyle} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <button onClick={add}>追加</button>
                <button onClick={importNormals}>公式の通常技を取り込む</button>
            </div>

            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 16 }}>全{moves?.length ?? 0}技</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 8 }}>
                {moves?.map(m => (
                    <li key={m.id} style={{ border: '1px solid #8884', borderRadius: 8, padding: '8px 12px' }}>
                        {/* 1行目: 表記・技名・削除 */}
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                            <strong style={{ whiteSpace: 'nowrap' }}>{m.notation}</strong>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 14 }}>{m.name}</span>
                            <button onClick={() => db.moves.delete(m.id)}>削除</button>
                        </div>
                        {/* 2行目: フレーム */}
                        <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>{frameText(m)}</div>
                    </li>
                ))}
            </ul>
        </section>
    )
}