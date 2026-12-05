import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
    db, newId, CHARACTER_ID, getMoves,
    type Kind, type HitState, type Position, type Recipe, type Step,
} from './db'
import { KIND_LABEL, HIT_LABEL, POSITION_LABEL } from './labels'

// 保存前の手順(画面の中だけで使う)
type DraftStep = { key: string; moveId: string; inputNote: string }

type Props = {
    editing?: { recipe: Recipe; steps: Step[] } // 渡されたら編集モード
    onDone?: () => void                          // 更新・キャンセル後に呼ぶ
}

export default function RecipeForm({ editing, onDone }: Props) {
    const moves = useLiveQuery(getMoves)
    const r = editing?.recipe

    // 編集モードなら、既存の値を初期値にする
    const [kind, setKind] = useState<Kind>(r?.kind ?? 'combo')
    const [title, setTitle] = useState(r?.title ?? '')
    const [hitState, setHitState] = useState<HitState>(r?.hitState ?? 'normal')
    const [position, setPosition] = useState<Position>(r?.position ?? 'center')
    const [driveCost, setDriveCost] = useState(r?.driveCost ?? 0)
    const [saCost, setSaCost] = useState(r?.saCost ?? 0)
    const [damage, setDamage] = useState(r?.damage?.toString() ?? '')
    const [notes, setNotes] = useState(r?.notes ?? '')
    const [steps, setSteps] = useState<DraftStep[]>(
        editing?.steps.map(s => ({ key: s.id, moveId: s.moveId ?? '', inputNote: s.inputNote })) ?? [],
    )

    if (moves && moves.length === 0) {
        return <p>先に「技マスタ」で技を登録してください。</p>
    }

    const addStep = () =>
        setSteps([...steps, { key: newId(), moveId: moves?.[0]?.id ?? '', inputNote: '' }])

    const updateStep = (key: string, patch: Partial<DraftStep>) =>
        setSteps(steps.map(s => (s.key === key ? { ...s, ...patch } : s)))

    const removeStep = (key: string) => setSteps(steps.filter(s => s.key !== key))

    const save = async () => {
        if (steps.length === 0) return
        const moveMap = new Map(moves?.map(m => [m.id, m]))
        const autoTitle = steps.map(s => moveMap.get(s.moveId)?.notation ?? '?').join(' > ')
        const now = Date.now()
        const recipeId = r?.id ?? newId()

        // 新規でも編集でも共通の項目
        const fields = {
            kind,
            title: title.trim() || autoTitle,
            notes,
            starterMoveId: steps[0].moveId || undefined,
            hitState,
            position,
            driveCost,
            saCost,
            damage: damage.trim() === '' ? undefined : Number(damage),
            updatedAt: now,
        }

        await db.transaction('rw', db.recipes, db.steps, async () => {
            if (r) {
                // 編集: レシピを上書きし、古い手順を消す
                await db.recipes.update(recipeId, fields)
                await db.steps.where('recipeId').equals(recipeId).delete()
            } else {
                // 新規: レシピを追加
                await db.recipes.add({
                    ...fields,
                    id: recipeId,
                    characterId: CHARACTER_ID,
                    isFavorite: false,
                    inUse: false,
                    createdAt: now,
                })
            }
            // どちらも、今の手順を入れる
            await db.steps.bulkAdd(
                steps.map((s, i) => ({
                    id: s.key,
                    recipeId,
                    order: i + 1,
                    moveId: s.moveId || undefined,
                    inputNote: s.inputNote,
                })),
            )
        })

        if (r) {
            onDone?.()
            return
        }
        setTitle('')
        setDamage('')
        setNotes('')
        setSteps([])
    }

    return (
        <div style={{ display: 'grid', gap: 8, padding: 12, border: '1px solid #8884', borderRadius: 8 }}>
            {r && <strong>編集中: {r.title}</strong>}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <select value={kind} onChange={e => setKind(e.target.value as Kind)}>
                    {Object.entries(KIND_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <select value={hitState} onChange={e => setHitState(e.target.value as HitState)}>
                    {Object.entries(HIT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <select value={position} onChange={e => setPosition(e.target.value as Position)}>
                    {Object.entries(POSITION_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label>Dゲージ <input type="number" min={0} max={6} value={driveCost}
                    onChange={e => setDriveCost(Number(e.target.value))} style={{ width: 56 }} /></label>
                <label>SA <input type="number" min={0} max={3} value={saCost}
                    onChange={e => setSaCost(Number(e.target.value))} style={{ width: 56 }} /></label>
                <label>ダメージ <input type="number" value={damage}
                    onChange={e => setDamage(e.target.value)} style={{ width: 80 }} /></label>
            </div>

            <input value={title} onChange={e => setTitle(e.target.value)}
                placeholder="タイトル(空欄なら手順から自動)" />

            <textarea value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="説明(使いどころ、注意点など)" rows={3} />

            <ol style={{ margin: 0, paddingLeft: 20 }}>
                {steps.map(s => (
                    <li key={s.key} style={{ marginBottom: 4 }}>
                        <select value={s.moveId} onChange={e => updateStep(s.key, { moveId: e.target.value })}>
                            {moves?.map(m => <option key={m.id} value={m.id}>{m.notation} {m.name}</option>)}
                        </select>
                        <input value={s.inputNote} onChange={e => updateStep(s.key, { inputNote: e.target.value })}
                            placeholder="メモ(目押し等)" style={{ width: 120, marginLeft: 4 }} />
                        <button onClick={() => removeStep(s.key)} style={{ marginLeft: 4 }}>×</button>
                    </li>
                ))}
            </ol>

            <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={addStep}>手順を追加</button>
                <button onClick={save} disabled={steps.length === 0}>{r ? '更新' : '保存'}</button>
                {r && <button onClick={onDone}>キャンセル</button>}
            </div>
        </div>
    )
}
