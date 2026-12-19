import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, getMoves, moveNotation, type Move, type MoveCategory } from './db'
import { CATEGORY_LABEL } from './labels'
import { getCharacter, type CharacterId } from './characters'

// 入力欄の値(入力中は文字列で持つ)
const emptyForm = {
    notation: '', name: '', alias: '', startup: '', active: '', recovery: '',
    onHit: '', onBlock: '', damage: '', cancel: '', notes: '',
    category: '' as MoveCategory | '',
}
type Form = typeof emptyForm

// 空欄なら undefined、それ以外は数値に変換
const toNum = (s: string) => (s.trim() === '' ? undefined : Number(s))
// 数値を入力欄用の文字列に(未入力なら空欄)
const toStr = (n?: number) => (n === undefined ? '' : String(n))
// +3 / -2 の形で表示
const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`)

// 登録済みの技を、入力欄の値に変換(編集用)
const toForm = (m: Move): Form => ({
    notation: m.notation,
    name: m.name,
    alias: m.alias ?? '',
    startup: toStr(m.startup),
    active: toStr(m.active),
    recovery: toStr(m.recovery),
    onHit: toStr(m.onHit),
    onBlock: toStr(m.onBlock),
    damage: toStr(m.damage),
    cancel: m.cancel ?? '',
    category: m.category ?? '',
    notes: m.notes ?? '',
})

// 公式の備考: 小さく薄い文字
const officialStyle = { fontSize: 12, opacity: 0.7, whiteSpace: 'pre-wrap' as const }
// 自分のメモ: 左に線を付けて公式と区別する
const memoStyle = { fontSize: 13, whiteSpace: 'pre-wrap' as const, borderLeft: '3px solid #8888', paddingLeft: 8 }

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
        m.cancel && `キャンセル ${m.cancel}`,
    ]
        .filter(Boolean)
        .join(' / ') || 'フレーム未入力'

export default function MovesPage({ characterId }: { characterId: CharacterId }) {
    const char = getCharacter(characterId)
    const [form, setForm] = useState<Form>(emptyForm)
    const [editingId, setEditingId] = useState<string | null>(null) // null なら新規追加
    const moves = useLiveQuery(() => getMoves(characterId), [characterId])
    const editing = moves?.find(m => m.id === editingId) // 編集中の技(公式の備考の表示用)

    const set = (key: keyof Form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setForm({ ...form, [key]: e.target.value })

    // 見出し付きの入力欄(値が入っていても何の欄か分かるように)
    const field = (title: string, key: keyof Form, placeholder: string, numeric = false, full = false) => (
        <label style={{ display: 'grid', gap: 2, fontSize: 12, minWidth: 0, ...(full ? { gridColumn: '1 / -1' } : {}) }}>
            <span style={{ opacity: 0.7 }}>{title}</span>
            <input type={numeric ? 'number' : 'text'} value={form[key]} onChange={set(key)}
                placeholder={placeholder} style={inputStyle} />
        </label>
    )

    const startEdit = (m: Move) => {
        setEditingId(m.id)
        setForm(toForm(m))
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const cancelEdit = () => {
        setEditingId(null)
        setForm(emptyForm)
    }

    const save = async () => {
        if (!form.name.trim() || !form.notation.trim()) return
        const now = Date.now()
        const fields = {
            name: form.name.trim(),
            alias: form.alias.trim() || undefined,
            notation: form.notation.trim(),
            startup: toNum(form.startup),
            active: toNum(form.active),
            recovery: toNum(form.recovery),
            onHit: toNum(form.onHit),
            onBlock: toNum(form.onBlock),
            damage: toNum(form.damage),
            cancel: form.cancel.trim() || undefined,
            category: form.category || undefined,
            notes: form.notes.trim() || undefined,
            updatedAt: now,
        }
        if (editingId) {
            await db.moves.update(editingId, fields)
        } else {
            await db.moves.add({ ...fields, id: newId(), characterId, createdAt: now })
        }
        cancelEdit()
    }

    const remove = async (id: string) => {
        if (id === editingId) cancelEdit()
        await db.moves.delete(id)
    }

    const importOfficial = async () => {
        const existing = await db.moves.where('characterId').equals(characterId).toArray()
        const byNotation = new Map(existing.map(m => [m.notation, m]))
        const now = Date.now()
        let added = 0
        let updated = 0

        await db.transaction('rw', db.moves, async () => {
            for (const [i, m] of char.seed.entries()) {
                const found = byNotation.get(m.notation)
                if (found) {
                    // すでにある技は、表示順・分類・キャンセル欄・公式の備考のうち、
                    // 実際に違う項目だけを最新にする(自分のメモはそのまま)
                    const changes: Partial<Move> = {}
                    if (found.sortOrder !== i + 1) changes.sortOrder = i + 1
                    if (found.category !== m.category) changes.category = m.category
                    if (found.cancel !== m.cancel) changes.cancel = m.cancel
                    if (found.officialNotes !== m.officialNotes) changes.officialNotes = m.officialNotes
                    // 前の版でメモ欄に入れていた公式の備考は、公式の欄に移したので消す
                    if (found.notes && found.notes === m.officialNotes) changes.notes = undefined

                    // 何も変わらない技は更新日時も変えない
                    // (変えると、端末間のマージでこちらが「新しい」と判定され、相手側のメモを上書きしてしまう)
                    if (Object.keys(changes).length > 0) {
                        await db.moves.update(found.id, { ...changes, updatedAt: now })
                        updated++
                    }
                } else {
                    await db.moves.add({
                        ...m,
                        sortOrder: i + 1,
                        id: newId(),
                        characterId,
                        createdAt: now,
                        updatedAt: now,
                    })
                    added++
                }
            }
        })

        alert(`${added}件追加、${updated}件を公式の最新に更新しました(変更のない技はそのまま)`)
    }

    return (
        <section>
            {editingId && <strong style={{ display: 'block', marginBottom: 8 }}>編集中: {form.notation}</strong>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {field('表記', 'notation', '例: 2MP')}
                {field('通称', 'alias', '例: 中足、大足')}
                {field('技名', 'name', '例: しゃがみ中P', false, true)}
                {field('発生F', 'startup', '', true)}
                {field('ダメージ', 'damage', '', true)}
                {field('持続F', 'active', '', true)}
                {field('硬直F', 'recovery', '', true)}
                {field('ヒット時F', 'onHit', '', true)}
                {field('ガード時F', 'onBlock', '', true)}
                {field('キャンセル', 'cancel', '例: C / SA / SA3')}
                <label style={{ display: 'grid', gap: 2, fontSize: 12, minWidth: 0 }}>
                    <span style={{ opacity: 0.7 }}>分類</span>
                    <select value={form.category} style={inputStyle}
                        onChange={e => setForm({ ...form, category: e.target.value as Form['category'] })}>
                        <option value="">その他</option>
                        {Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                </label>
            </div>
            {editing?.officialNotes && (
                <div style={{ ...officialStyle, marginTop: 8 }}>
                    <div style={{ fontWeight: 600 }}>公式の備考</div>
                    {editing.officialNotes}
                </div>
            )}
            <textarea value={form.notes} onChange={set('notes')} placeholder="自分のメモ(使いどころ、注意点など)"
                rows={3} style={{ ...inputStyle, marginTop: 8 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <button onClick={save}>{editingId ? '更新' : '追加'}</button>
                {editingId && <button onClick={cancelEdit}>キャンセル</button>}
                {!editingId && <button onClick={importOfficial}>{char.name}の公式データを取り込む</button>}
            </div>

            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 16 }}>全{moves?.length ?? 0}技</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 8 }}>
                {moves?.map(m => (
                    <li key={m.id} style={{
                        border: '1px solid #8884',
                        borderRadius: 8,
                        padding: '8px 12px',
                        opacity: m.id === editingId ? 0.5 : 1,
                    }}>
                        {/* 1行目: 表記(通称があれば通称)・技名・操作 */}
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                            <strong style={{ whiteSpace: 'nowrap' }}>{moveNotation(m)}</strong>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 14 }}>{m.name}</span>
                            <button onClick={() => startEdit(m)}>編集</button>
                            <button onClick={() => remove(m.id)}>削除</button>
                        </div>
                        {/* 2行目: フレーム */}
                        <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>{frameText(m)}</div>
                        {/* 3行目以降: 公式の備考と自分のメモ */}
                        {m.officialNotes && <div style={{ ...officialStyle, marginTop: 4 }}>{m.officialNotes}</div>}
                        {m.notes && <div style={{ ...memoStyle, marginTop: 6 }}>{m.notes}</div>}
                    </li>
                ))}
            </ul>
        </section>
    )
}
