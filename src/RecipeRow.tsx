import type { ReactNode } from 'react'
import type { Mastery, Recipe, Step } from './db'
import { KIND_LABEL, CONTACT_LABEL, POSITION_LABEL, MASTERY_LABEL } from './labels'
import type { Segment } from './stepTree'
import RecipeRoute, { type RefTarget } from './RecipeRoute'

type Props = {
    recipe: Recipe
    tree: Segment[]
    tagNames: string[]                 // 付いているタグの名前
    label: (s: Step) => ReactNode      // 手順の表示名(メモ付き)
    refs: Map<string, RefTarget>       // 手順が参照できるレシピ
    editing: boolean
    removable: boolean                 // 削除できるか(フォームを開いている間はできない)
    onEdit: () => void
    onRemove: () => void
    onChangeMastery: (m: Mastery) => void
    onTogglePin: () => void
}

const small = { fontSize: 13 }

// 習得度ごとの色(半透明なのでダークモードでも見える)
const MASTERY_COLOR: Record<Mastery, string> = {
    0: '#8883',
    1: '#f0a03a55',
    2: '#3a8ef055',
    3: '#3ab06a66',
}

export default function RecipeRow({
    recipe: r, tree, tagNames, label, refs, editing, removable, onEdit, onRemove, onChangeMastery, onTogglePin,
}: Props) {
    return (
        <li style={{ padding: '8px 0', borderBottom: '1px solid #8884', opacity: editing ? 0.5 : 1 }}>
            {/* 1行目: タイトル・ピン・習得度 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <strong style={{ flex: 1, minWidth: 0 }}>{r.title}</strong>
                {/* ピンが付いていないときは、薄い白黒の絵文字にする */}
                <button onClick={onTogglePin} aria-pressed={!!r.pinned} aria-label="ピン"
                    title={r.pinned ? 'ピンを外す' : 'ピンを付ける'}
                    style={{
                        fontSize: 12, padding: '2px 6px', borderRadius: 12, border: '1px solid #8886',
                        background: r.pinned ? '#3a8ef040' : 'transparent',
                        filter: r.pinned ? 'none' : 'grayscale(1)', opacity: r.pinned ? 1 : 0.5,
                    }}>
                    📌
                </button>
                <select value={r.mastery} onChange={e => onChangeMastery(Number(e.target.value) as Mastery)}
                    aria-label="習得度"
                    style={{ fontSize: 12, borderRadius: 12, padding: '2px 4px', border: '1px solid #8886', background: MASTERY_COLOR[r.mastery], color: 'inherit' }}>
                    {Object.entries(MASTERY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
            </div>

            {/* 2行目: 状況・ダメージと操作ボタン */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...small }}>
                <span style={{ flex: 1, minWidth: 0, opacity: 0.8 }}>
                    {KIND_LABEL[r.kind]} / {r.contacts.map(c => CONTACT_LABEL[c]).join('・')} / {POSITION_LABEL[r.position]}
                    {r.damage !== undefined && ` / ${r.damage}ダメ`}
                </span>
                <button onClick={onEdit}>編集</button>
                <button onClick={onRemove} disabled={!removable}>削除</button>
            </div>

            {/* タグ */}
            {tagNames.length > 0 && (
                <div style={{ fontSize: 12, opacity: 0.8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {tagNames.map(n => <span key={n}>#{n}</span>)}
                </div>
            )}

            {/* 3行目以降: メモと手順 */}
            {r.notes && (
                <div style={{ fontSize: 15, whiteSpace: 'pre-wrap', marginBottom: 4, opacity: 0.9 }}>{r.notes}</div>
            )}
            {tree.length > 0 && (
                <div style={small}>
                    <RecipeRoute segments={tree} label={label} refs={refs} path={[r.id]} />
                </div>
            )}
        </li>
    )
}
