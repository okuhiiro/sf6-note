import { useState, type MouseEvent } from 'react'
import type { Mastery, Recipe, Step } from './db'
import { KIND_LABEL, HIT_LABEL, POSITION_LABEL, MASTERY_LABEL } from './labels'
import { countSteps, hasBranch, mainPath, type Segment } from './stepTree'
import RouteView from './RouteView'

type Props = {
    recipe: Recipe
    tree: Segment[]
    tagNames: string[]                 // 付いているタグの名前
    label: (s: Step) => string         // 手順の表示名(メモ付き)
    notation: (s: Step) => string      // 手順の表記だけ(要約用)
    editing: boolean
    onEdit: () => void
    onRemove: () => void
    onToggleFavorite: () => void
    onChangeMastery: (m: Mastery) => void
}

// この手数以上なら折りたたむ(分岐した枝の手順も数える)
const FOLD_STEPS = 8

const small = { fontSize: 13 }
const quiet = { opacity: 0.6 }

// 習得度ごとの色(半透明なのでダークモードでも見える)
const MASTERY_COLOR: Record<Mastery, string> = {
    0: '#8883',
    1: '#f0a03a55',
    2: '#3a8ef055',
    3: '#3ab06a66',
}

export default function RecipeRow({
    recipe: r, tree, tagNames, label, notation, editing, onEdit, onRemove, onToggleFavorite, onChangeMastery,
}: Props) {
    const mastery = r.mastery ?? 0
    const [open, setOpen] = useState(false)

    // 手順の部分のどこを押しても開閉する(ボタンは二重に反応しないように止める)
    const toggle = (e: MouseEvent) => {
        e.stopPropagation()
        setOpen(!open)
    }

    const total = countSteps(tree)
    const branched = hasBranch(tree)
    const foldable = total >= FOLD_STEPS

    // 要約: 最初の枝をたどって「始動 › … › 締め」
    const path = mainPath(tree).map(notation)
    const summary = (path.length <= 3 ? path : [path[0], '…', path[path.length - 1]]).join(' › ')
    const info = [`${total}手`, branched && '分岐あり', r.notes && 'メモあり'].filter(Boolean).join('・')

    return (
        <li style={{ padding: '8px 0', borderBottom: '1px solid #8884', opacity: editing ? 0.5 : 1 }}>
            {/* 1行目: お気に入り・タイトル・習得度 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button onClick={onToggleFavorite} aria-pressed={r.isFavorite}
                    title={r.isFavorite ? 'お気に入りから外す' : 'お気に入りにする'}
                    style={{ background: 'none', border: 'none', padding: '0 2px', fontSize: 20, lineHeight: 1, cursor: 'pointer', color: r.isFavorite ? '#e0a800' : 'inherit', opacity: r.isFavorite ? 1 : 0.5 }}>
                    {r.isFavorite ? '★' : '☆'}
                </button>
                <strong style={{ flex: 1, minWidth: 0 }}>{r.title}</strong>
                <select value={mastery} onChange={e => onChangeMastery(Number(e.target.value) as Mastery)}
                    aria-label="習得度"
                    style={{ fontSize: 12, borderRadius: 12, padding: '2px 4px', border: '1px solid #8886', background: MASTERY_COLOR[mastery], color: 'inherit' }}>
                    {Object.entries(MASTERY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
            </div>

            {/* 2行目: 状況・ダメージと操作ボタン */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...small }}>
                <span style={{ flex: 1, minWidth: 0, opacity: 0.8 }}>
                    {KIND_LABEL[r.kind]} / {HIT_LABEL[r.hitState]} / {POSITION_LABEL[r.position]} / D{r.driveCost} SA{r.saCost}
                    {r.damage !== undefined && ` / ${r.damage}ダメ`}
                </span>
                <button onClick={onEdit}>編集</button>
                <button onClick={onRemove}>削除</button>
            </div>

            {/* タグ */}
            {tagNames.length > 0 && (
                <div style={{ fontSize: 12, opacity: 0.8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {tagNames.map(n => <span key={n}>#{n}</span>)}
                </div>
            )}

            {/* 3行目以降: 手順(短ければそのまま、長ければ要約 ⇔ 全体) */}
            {tree.length > 0 && !foldable && (
                <div style={small}>
                    <RouteView segments={tree} label={label} />
                </div>
            )}
            {!foldable && r.notes && (
                <div style={{ ...small, whiteSpace: 'pre-wrap', marginTop: 4, opacity: 0.9 }}>{r.notes}</div>
            )}

            {tree.length > 0 && foldable && (
                <div style={{ ...small, cursor: 'pointer' }} onClick={() => setOpen(!open)}>
                    {open ? (
                        <>
                            <RouteView segments={tree} label={label} />
                            {r.notes && (
                                <div style={{ whiteSpace: 'pre-wrap', marginTop: 4, opacity: 0.9 }}>{r.notes}</div>
                            )}
                            <button onClick={toggle} aria-expanded style={{ marginTop: 4 }}>▲ 閉じる</button>
                        </>
                    ) : (
                        <div>
                            {summary} <span style={quiet}>({info})</span>
                            <button onClick={toggle} aria-expanded={false} style={{ marginLeft: 8 }}>▼ 全体</button>
                        </div>
                    )}
                </div>
            )}
        </li>
    )
}
