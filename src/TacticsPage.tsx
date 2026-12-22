import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, getMoves, moveNotation, type Move, type Purpose, type Tactic } from './db'
import { PURPOSE_LABEL } from './labels'
import type { CharacterId } from './characters'
import MovePicker from './MovePicker'

const PURPOSES = Object.keys(PURPOSE_LABEL) as Purpose[]
// 一覧で用途の順に並べるための順位
const PURPOSE_RANK = new Map(PURPOSES.map((p, i) => [p, i]))

// 用途を表示順(タブの順)に並べる。今の用途にない値(昔の名前など)は除く
const sortPurposes = (ps: Purpose[]) =>
    ps.filter(p => PURPOSE_RANK.has(p)).sort((a, b) => PURPOSE_RANK.get(a)! - PURPOSE_RANK.get(b)!)

// 3行目の自分のメモ(技マスタと同じ見た目)
const memoStyle = { fontSize: 13, whiteSpace: 'pre-wrap' as const, borderLeft: '3px solid #8888', paddingLeft: 8 }
const inputStyle = { width: '100%', minWidth: 0, boxSizing: 'border-box' as const }

// 1列のグリッド。長い技名より狭く縮めるようにする(ただの display: grid だと、スマホで横にはみ出す)
const oneColumn = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }

// OR の技のボタン(レシピの手順と同じ見た目)
const altChipStyle = {
    fontSize: 12,
    padding: '2px 8px',
    borderRadius: 12,
    border: '1px solid #8886',
    background: 'transparent',
    color: 'inherit',
}

type FormProps = {
    characterId: CharacterId
    moves: Move[]
    editing?: Tactic
    defaultPurpose?: Purpose // 新規のとき、最初に選んでおく用途(開いているタブ)
    onDone: () => void
}

// 登録・編集のフォーム。開き直すたびに初期化されるよう、呼び出し側で key を付ける
function TacticForm({ characterId, moves, editing, defaultPurpose, onDone }: FormProps) {
    // 技の手順。1つの手順は OR の技の配列(先頭が本命)。新規は空の手順を1つ置いて始める
    const [steps, setSteps] = useState<string[][]>(editing?.steps.length ? editing.steps : [[]])
    const [purposes, setPurposes] = useState<Purpose[]>(
        editing ? sortPurposes(editing.purposes) : [defaultPurpose ?? 'sashi'])
    const [notes, setNotes] = useState(editing?.notes ?? '')
    // 技選びのパネルを開いている手順の番号と、OR の技を足すか(null なら閉じている)
    const [picking, setPicking] = useState<{ index: number; alt: boolean } | null>(null)
    const isPicking = (index: number, alt: boolean) => picking?.index === index && picking.alt === alt

    const moveById = new Map(moves.map(m => [m.id, m]))

    const updateStep = (index: number, ids: string[]) =>
        setSteps(steps.map((s, i) => (i === index ? ids : s)))

    // 選んだ技を入れる。本命なら差し替え、OR なら足す(同じ手順に同じ技は二重に入れない)
    const selectMove = (index: number, id: string, alt: boolean) => {
        const ids = steps[index]
        updateStep(index, alt ? [...ids, id] : [id, ...ids.slice(1).filter(x => x !== id)])
        setPicking(null)
    }

    // 続けて出す技の手順を足し、すぐ技を選べるようにする
    const addStep = () => {
        setSteps([...steps, []])
        setPicking({ index: steps.length, alt: false })
    }

    const removeStep = (index: number) => {
        setSteps(steps.filter((_, i) => i !== index))
        setPicking(null)
    }

    const togglePurpose = (p: Purpose) =>
        setPurposes(purposes.includes(p) ? purposes.filter(x => x !== p) : sortPurposes([...purposes, p]))

    // 技を選んでいない手順は保存しない
    const filled = steps.filter(s => s.length > 0)
    const canSave = filled.length > 0 && purposes.length > 0

    const save = async () => {
        if (!canSave) return
        const fields = { steps: filled, purposes, notes: notes.trim(), updatedAt: Date.now() }
        if (editing) {
            await db.tactics.update(editing.id, fields)
        } else {
            await db.tactics.add({ ...fields, id: newId(), characterId, createdAt: fields.updatedAt })
        }
        onDone()
    }

    // 手順1行分: 1行目に技と手順を消すボタン、(あれば)OR の技、技選びのパネル
    const stepRow = (ids: string[], index: number) => {
        const main = moveById.get(ids[0])
        const altIds = ids.slice(1)
        return (
            <div key={index} style={{ ...oneColumn, gap: 4 }}>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    {/* 押すと技選びのパネルを開く */}
                    <button onClick={() => setPicking(isPicking(index, false) ? null : { index, alt: false })}
                        aria-expanded={isPicking(index, false)}
                        style={{ flex: 1, minWidth: 0, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {main
                            ? <><strong>{moveNotation(main)}</strong> {main.name}</>
                            : <span style={{ opacity: 0.6 }}>技を選ぶ ▼</span>}
                    </button>
                    <button onClick={() => setPicking(isPicking(index, true) ? null : { index, alt: true })}
                        aria-expanded={isPicking(index, true)}
                        disabled={ids.length === 0} title="この手順で OR で使える技を足す">
                        {isPicking(index, true) ? '－' : '＋'}OR
                    </button>
                    <button onClick={() => removeStep(index)} disabled={steps.length === 1}
                        title="この手順を消す" aria-label="この手順を消す">×</button>
                </div>
                {altIds.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span style={{ fontSize: 12, opacity: 0.7 }}>OR:</span>
                        {altIds.map(id => {
                            const alt = moveById.get(id)
                            return (
                                <button key={id} onClick={() => updateStep(index, ids.filter(x => x !== id))}
                                    title={`${alt ? alt.name : ''} を外す`} style={altChipStyle}>
                                    {alt ? moveNotation(alt) : '?'} ×
                                </button>
                            )
                        })}
                    </div>
                )}
                {picking?.index === index && (
                    <MovePicker key={picking.alt ? 'alt' : 'main'} moves={moves}
                        value={picking.alt ? '' : ids[0] ?? ''}
                        disabledIds={picking.alt ? ids : undefined}
                        onClose={() => setPicking(null)}
                        onSelect={id => selectMove(index, id, picking.alt)} />
                )}
            </div>
        )
    }

    return (
        <div style={{ ...oneColumn, gap: 8, border: '1px solid #8886', borderRadius: 8, padding: 8, marginBottom: 8 }}>
            {editing && <strong>編集中</strong>}

            {/* 技の手順: 上から順に出す。「＋ 続けて技を足す」で次の手順を足す */}
            <div style={{ ...oneColumn, gap: 8 }}>
                {steps.map(stepRow)}
                <div>
                    <button onClick={addStep} disabled={steps[steps.length - 1].length === 0}>＋ 続けて技を足す</button>
                </div>
            </div>

            {/* 用途: 複数選べる(最低1つ) */}
            <fieldset style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
                <legend style={{ fontSize: 12, opacity: 0.7, padding: 0, marginBottom: 2 }}>用途(複数選べます)</legend>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {PURPOSES.map(p => (
                        <label key={p} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <input type="checkbox" checked={purposes.includes(p)} onChange={() => togglePurpose(p)} />
                            {PURPOSE_LABEL[p]}
                        </label>
                    ))}
                </div>
            </fieldset>

            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} style={inputStyle}
                placeholder="使いどころ、注意点など(例: 相手の前歩きに。ガードされたら止める)" />

            <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={save} disabled={!canSave}>{editing ? '更新' : '追加'}</button>
                <button onClick={onDone}>キャンセル</button>
            </div>
        </div>
    )
}

export default function TacticsPage({ characterId }: { characterId: CharacterId }) {
    const [tab, setTab] = useState<Purpose | 'all'>('all')
    const [formOpen, setFormOpen] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)

    const moves = useLiveQuery(() => getMoves(characterId), [characterId])
    const tactics = useLiveQuery(
        () => db.tactics.where('characterId').equals(characterId).toArray(),
        [characterId],
    )

    const moveMap = new Map(moves?.map(m => [m.id, m]))
    const moveOrder = new Map(moves?.map((m, i) => [m.id, i]))
    const editing = tactics?.find(t => t.id === editingId)

    // 最初の手順の本命の技(先頭の技)の技マスタの順 → 登録順。消された技(技マスタにない)は最後
    const sorted = [...(tactics ?? [])].sort((a, b) =>
        (moveOrder.get(a.steps[0]?.[0]) ?? Infinity) - (moveOrder.get(b.steps[0]?.[0]) ?? Infinity)
        || a.createdAt - b.createdAt)
    const visible = tab === 'all' ? sorted : sorted.filter(t => t.purposes.includes(tab))

    const countOf = (p: Purpose) => tactics?.filter(t => t.purposes.includes(p)).length ?? 0

    const startEdit = (id: string) => {
        setEditingId(id)
        setFormOpen(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    // 技の表記(例: 2MP → 2HP、OR の技があれば 2LP・5LP → 2HP)。確認の文に使う
    const notationOf = (t: Tactic) =>
        t.steps.map(ids => ids.map(id => { const m = moveMap.get(id); return m ? moveNotation(m) : '?' }).join('・'))
            .join(' → ')

    const remove = async (t: Tactic) => {
        const name = notationOf(t)
        if (!window.confirm(`「${name}」の立ち回りを削除します。元に戻せません。よろしいですか?`)) return
        if (t.id === editingId) setEditingId(null)
        await db.tactics.delete(t.id)
    }

    const tabs: { key: Purpose | 'all'; label: string }[] = [
        { key: 'all', label: `すべて ${tactics?.length ?? 0}` },
        ...PURPOSES.map(p => ({ key: p, label: `${PURPOSE_LABEL[p]} ${countOf(p)}` })),
    ]

    return (
        <section>
            <div style={{ marginBottom: 8 }}>
                <button onClick={() => setFormOpen(!formOpen)} aria-expanded={formOpen}
                    disabled={!!editing || !moves?.length} style={{ fontWeight: 700 }}>
                    {formOpen ? '－' : '＋'} 新しい立ち回り
                </button>
            </div>
            {moves?.length === 0 && (
                <p style={{ fontSize: 13, opacity: 0.8 }}>
                    技マスタに技がありません。「技マスタ」タブで公式データを取り込んでください。
                </p>
            )}

            {moves && editing ? (
                <TacticForm key={editing.id} characterId={characterId} moves={moves} editing={editing}
                    onDone={() => setEditingId(null)} />
            ) : moves && formOpen && (
                <TacticForm key="new" characterId={characterId} moves={moves}
                    defaultPurpose={tab === 'all' ? undefined : tab} onDone={() => setFormOpen(false)} />
            )}

            {/* 用途のタブ */}
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {tabs.map(t => (
                    <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key}
                        style={{ fontWeight: tab === t.key ? 700 : 400, opacity: tab === t.key ? 1 : 0.7 }}>
                        {t.label}
                    </button>
                ))}
            </div>

            <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 8 }}>
                {visible.map(t => {
                    return (
                        <li key={t.id} style={{
                            border: '1px solid #8884', borderRadius: 8, padding: '8px 12px',
                            opacity: t.id === editingId ? 0.5 : 1,
                        }}>
                            {/* 技の手順(上から順。OR で使える技は1つずつ改行)と操作 */}
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                                <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 2 }}>
                                    {/* 2手順目からは、OR の技の全部の行に「→」を付ける。
                                        手順の区切りが分かるように、2手順目からは1段ずつ字下げする */}
                                    {t.steps.flatMap((ids, i) => ids.map(id => {
                                        const m = moveMap.get(id)
                                        return (
                                            <div key={`${i}-${id}`} style={{ marginLeft: `${i * 1.4}em` }}>
                                                <span aria-hidden style={{ display: 'inline-block', width: '1.4em', opacity: 0.6 }}>
                                                    {i > 0 && '→'}
                                                </span>
                                                <strong>{m ? moveNotation(m) : '?'}</strong>
                                                {m && <span style={{ fontSize: 14, marginLeft: 8 }}>{m.name}</span>}
                                            </div>
                                        )
                                    }))}
                                </div>
                                <button onClick={() => startEdit(t.id)}>編集</button>
                                <button onClick={() => remove(t)}>削除</button>
                            </div>
                            {/* 2行目: 用途 */}
                            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>{sortPurposes(t.purposes).map(p => PURPOSE_LABEL[p]).join('・')}</div>
                            {t.notes && <div style={{ ...memoStyle, marginTop: 6 }}>{t.notes}</div>}
                        </li>
                    )
                })}
            </ul>
            {tactics && visible.length === 0 && (
                <p style={{ fontSize: 13, opacity: 0.8 }}>
                    {tactics.length === 0 ? 'まだ登録がありません。' : 'この用途の登録はありません。'}
                </p>
            )}
        </section>
    )
}
