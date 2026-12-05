import { useState, type MouseEvent } from 'react'
import type { Recipe, Step } from './db'
import { KIND_LABEL, HIT_LABEL, POSITION_LABEL } from './labels'
import { countSteps, hasBranch, mainPath, type Segment } from './stepTree'
import RouteView from './RouteView'

type Props = {
    recipe: Recipe
    tree: Segment[]
    label: (s: Step) => string         // 手順の表示名(メモ付き)
    notation: (s: Step) => string      // 手順の表記だけ(要約用)
    editing: boolean
    onEdit: () => void
    onRemove: () => void
}

// この手数以上なら折りたたむ(分岐した枝の手順も数える)
const FOLD_STEPS = 8

const small = { fontSize: 13 }
const quiet = { opacity: 0.6 }

export default function RecipeRow({ recipe: r, tree, label, notation, editing, onEdit, onRemove }: Props) {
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
            {/* 1行目: タイトルとダメージ */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <strong style={{ flex: 1, minWidth: 0 }}>{r.title}</strong>
                {r.damage !== undefined && <span style={{ ...small, whiteSpace: 'nowrap' }}>{r.damage}ダメ</span>}
            </div>

            {/* 2行目: 状況と操作ボタン */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...small }}>
                <span style={{ flex: 1, minWidth: 0, opacity: 0.8 }}>
                    {KIND_LABEL[r.kind]} / {HIT_LABEL[r.hitState]} / {POSITION_LABEL[r.position]} / D{r.driveCost} SA{r.saCost}
                </span>
                <button onClick={onEdit}>編集</button>
                <button onClick={onRemove}>削除</button>
            </div>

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
