import { useState, type ReactNode } from 'react'
import type { Step } from './db'
import { DELETED_RECIPE_LABEL, allSteps, type Segment } from './stepTree'
import RouteView from './RouteView'

// 参照先のレシピ
// name は手順の枠に出す名前(始動技)、title は開いた中身の見出し
export type RefTarget = { name: string; title: string; notes: string; tree: Segment[] }

type Props = {
    segments: Segment[]
    label: (s: Step) => ReactNode   // 開かない手順(技・メモ・自分自身へのループ)の表示名
    refs: Map<string, RefTarget>    // 参照先になりうるレシピ(id で引く)
    path: string[]                  // ここまでに開いてきたレシピの id(ループの打ち切り用)
}

const noteStyle = { fontSize: 13, opacity: 0.7, marginLeft: 4, fontWeight: 400 }

// 枠の中の、参照先を開くボタン。ボタンの見た目は消して、枠の文字と同じにする
const refButtonStyle = {
    background: 'none',
    border: 'none',
    padding: 0,
    color: 'inherit',
    font: 'inherit',
    fontWeight: 700,
    textAlign: 'left' as const,
    cursor: 'pointer',
}

// 手順の表示。他のレシピを参照する手順は、始動技の枠を押すと、手順の下に中身を開く
export default function RecipeRoute({ segments, label, refs, path }: Props) {
    const [openIds, setOpenIds] = useState<string[]>([])
    const toggle = (id: string) =>
        setOpenIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

    const stepLabel = (s: Step) => {
        const id = s.refRecipeId
        if (!id || id === s.recipeId) return label(s)
        const target = refs.get(id)
        const open = openIds.includes(id)
        return (
            <>
                {!target ? (
                    <span style={{ opacity: 0.7 }}>{DELETED_RECIPE_LABEL}</span>
                ) : path.includes(id) ? (
                    // すでに開いているレシピに戻る(ループ)ので、もう開かない
                    <strong>↻{target.name}</strong>
                ) : (
                    <button type="button" onClick={() => toggle(id)} aria-expanded={open} style={refButtonStyle}>
                        {target.name} {open ? '▲' : '▼'}
                    </button>
                )}
                {s.inputNote && <span style={noteStyle}>({s.inputNote})</span>}
            </>
        )
    }

    // 開いている参照先。開いた順ではなく、手順の表示順(上から)に並べる。
    // 同じレシピを何度も参照しているときは、最初の手順の位置に1つだけ出す
    const usedIds = new Set(allSteps(segments).flatMap(s => s.refRecipeId ?? []))
    const panels = [...usedIds].flatMap(id => {
        const target = refs.get(id)
        return target && openIds.includes(id) && !path.includes(id) ? [{ id, ...target }] : []
    })

    return (
        <>
            <RouteView segments={segments} label={stepLabel} />
            {panels.map(p => (
                <div key={p.id} style={{ borderLeft: '3px solid var(--accent-border)', paddingLeft: 8, marginTop: 6 }}>
                    <div style={{ fontWeight: 700, opacity: 0.8 }}>{p.title}</div>
                    {p.notes && <div style={{ whiteSpace: 'pre-wrap', marginBottom: 4, opacity: 0.9 }}>{p.notes}</div>}
                    <RecipeRoute segments={p.tree} label={label} refs={refs} path={[...path, p.id]} />
                </div>
            ))}
        </>
    )
}
