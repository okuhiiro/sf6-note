import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Step } from './db'
import { isNoteOnly, type Segment } from './stepTree'
import { BRANCH_INDENT, LINE_COLOR, LINE_X, branchElbowStyle, branchVerticalStyle } from './branchLine'

type Props = {
    segments: Segment[]
    label: (s: Step) => ReactNode
}

// 技1つ分の枠。色とフォントは明暗のテーマで切り替わる index.css の値を使う
// (文字の太さは label 側で指定: 表記は太字、メモは標準)
const stepStyle = {
    display: 'inline-block',
    background: 'var(--code-bg)',
    border: '1px solid var(--border)',
    borderRadius: 4,
    padding: '2px 6px',
    margin: '2px 0',
    fontFamily: 'var(--mono)',
    fontSize: 14,
}

// 技のない(メモだけの)手順の枠。技の枠と見分けるため、点線・背景なし・等幅でない文字にする
const noteStepStyle = {
    background: 'transparent',
    border: '1px dashed var(--border)',
    fontFamily: 'inherit',
}

// 他のレシピを参照する手順の枠。押して開けることが分かるように、色付きの枠にする
const refStepStyle = {
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
}

// 手順の内容に合わせた枠
const boxStyle = (s: Step) =>
    s.refRecipeId ? { ...stepStyle, ...refStepStyle } : isNoteOnly(s) ? { ...stepStyle, ...noteStepStyle } : stepStyle

// 技と技の間の区切り(→)
const separatorStyle = {
    display: 'inline-block',
    width: 22,
    margin: '0 2px',
    textAlign: 'center' as const,
    opacity: 0.7,
    fontSize: 18,
    fontWeight: 700,
    lineHeight: 1,
}

// 手順が下の行に回るとき、行と行の間に置く矢印(→の代わり)。1行まるごと使う。
// 上の行の最後の技の下から出て、左へ戻り、次の行の最初の技へ下りる(改行のような形)
const DOWN_HEIGHT = 22
const downStyle = {
    flexBasis: '100%',
    position: 'relative' as const,
    height: DOWN_HEIGHT,
    opacity: 0.7,
}

// 折り返しの矢印: from の位置から下り、to の位置へ横に進み、to で下りて矢じりをつける
const ARROW_R = 6
const wrapArrowPath = (from: number, to: number) => {
    const h = DOWN_HEIGHT
    const mid = h / 2
    const head = `M${to - 4} ${h - 6} L${to} ${h - 1} L${to + 4} ${h - 6}`
    if (Math.abs(from - to) < ARROW_R * 2) return `M${to} 0 V${h - 1} ${head}` // ほぼ真下なら、矢じりの位置でまっすぐ
    const dir = to < from ? -1 : 1
    return [
        `M${from} 0 V${mid - ARROW_R}`,
        `Q${from} ${mid} ${from + dir * ARROW_R} ${mid}`,
        `H${to - dir * ARROW_R}`,
        `Q${to} ${mid} ${to} ${mid + ARROW_R}`,
        `V${h - 1}`,
        head,
    ].join(' ')
}

// 手順の並びの、1行ぶんの並べ方
const chainStyle = { display: 'flex', alignItems: 'center', flexWrap: 'wrap' as const }

const GAP = 4                  // 枝と枝の間の隙間

// 手順の最後の技から、続く分岐の縦線までをつなぐ線(技の真下から出て、横に進み、縦線へ合流する)
const TRUNK_HEIGHT = 14
const trunkPath = (from: number, to: number) => {
    const h = TRUNK_HEIGHT
    const mid = h / 2
    const x = to + LINE_X                // 縦線(1px)の真ん中
    const gap = Math.abs(from - x)
    if (gap < 1) return `M${from} -2 V${h}`
    const r = Math.min(ARROW_R, gap / 2)
    const dir = x < from ? -1 : 1
    return `M${from} -2 V${mid - r} Q${from} ${mid} ${from + dir * r} ${mid} H${x - dir * r} Q${x} ${mid} ${x} ${mid + r} V${h}`
}

// 折り返しの矢印の位置(左端から): 上の行の最後の技の真ん中 → 次の行の最初の技の真ん中
type Wrap = { from: number; to: number }

// 1本の道の手順の並び。技は線の右側の中だけで折り返し、2行目も1行目の技にそろえる。
// 次の手順が下の行に回るところは、→ のかわりに、行と行の間に折り返しの矢印の行を入れる。
//
// 折り返しの位置は、見えない複製(→ だけで並べたもの)の位置を測って調べる。
// 実際の表示に矢印の行を入れると、そこで必ず改行されて「収まるようになった」ことが測れなくなるため。
// 画面の幅や文字の長さが変わるたびに測り直す
function Chain({ steps, label, elbow, trunkX }: {
    steps: Step[]; label: Props['label']; elbow?: 'mid' | 'last'
    trunkX?: number // 続く分岐の縦線の位置(左端から)。分岐が続くときだけ渡す
}) {
    const ghostRef = useRef<HTMLDivElement>(null)
    const [wraps, setWraps] = useState<(Wrap | null)[]>([])
    const [lastX, setLastX] = useState(0) // 最後の技の真ん中の位置(左端から)

    // wraps[i]: i 番目の次の手順が、i 番目より下の行にあるときの矢印の位置。なければ null
    useLayoutEffect(() => {
        const ghost = ghostRef.current
        if (!ghost) return
        const measure = () => {
            const rects = Array.from(ghost.children).map(c => c.getBoundingClientRect())
            const left = ghost.getBoundingClientRect().left
            const mid = (r: DOMRect) => Math.round(r.left + r.width / 2 - left)
            const next = rects.map((r, i): Wrap | null =>
                i < rects.length - 1 && rects[i + 1].top >= r.bottom - 1 ? { from: mid(r), to: mid(rects[i + 1]) } : null)
            const same = (a: Wrap | null, b: Wrap | null) => a === b || (!!a && !!b && a.from === b.from && a.to === b.to)
            if (rects.length > 0) setLastX(mid(rects[rects.length - 1]))
            setWraps(prev => (prev.length === next.length && prev.every((v, i) => same(v, next[i])) ? prev : next))
        }
        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(ghost)
        ghost.childNodes.forEach(c => ro.observe(c as Element))
        return () => ro.disconnect()
    })

    // 手順1つぶん(枠と、次への区切り)
    const unit = (s: Step, idx: number, sep: boolean, withElbow: boolean) => (
        <span key={s.id} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            {/* 1つ目の技の左に、横線(最後の枝は上からの縦線とつないだ └ の形) */}
            {withElbow && elbow && idx === 0 && <span aria-hidden style={branchElbowStyle(elbow === 'last')} />}
            <span style={boxStyle(s)}>{label(s)}</span>
            {sep && <span style={separatorStyle}>→</span>}
        </span>
    )

    return (
        <div style={{ position: 'relative' }}>
            {/* 測るための複製: 見えず、場所も取らない */}
            <div ref={ghostRef} aria-hidden style={{
                ...chainStyle, position: 'absolute', top: 0, left: 0, right: 0, visibility: 'hidden', pointerEvents: 'none',
            }}>
                {steps.map((s, idx) => unit(s, idx, idx < steps.length - 1, false))}
            </div>
            <div style={chainStyle}>
                {steps.flatMap((s, idx) => {
                    const wrap = wraps[idx] ?? null
                    const items = [unit(s, idx, idx < steps.length - 1 && !wrap, true)]
                    if (wrap) {
                        items.push(
                            <span key={`${s.id}-down`} aria-hidden style={downStyle}>
                                <svg width="100%" height={DOWN_HEIGHT} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
                                    <path d={wrapArrowPath(wrap.from, wrap.to)} fill="none" stroke="currentColor"
                                        strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>,
                        )
                    }
                    return items
                })}
            </div>
            {trunkX !== undefined && (
                <div aria-hidden style={{ position: 'relative', height: TRUNK_HEIGHT }}>
                    <svg width="100%" height={TRUNK_HEIGHT} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
                        <path d={trunkPath(lastX, trunkX)} fill="none" stroke={LINE_COLOR} strokeWidth={1} />
                    </svg>
                </div>
            )}
        </div>
    )
}

// 手順を分岐つきで表示する。技は1つずつ枠で囲み、→ で区切る(下の行に回るときは折り返しの矢印の行)
//   [5LK] → [5LP]
//     ├─ [623HP]
//     └─ [236HP] → [j.PP] → [214214P]
// 続く分岐の左の余白(この枝が、さらに枝分かれの中にあるときは小さめ)
const branchIndent = (branching: boolean) => (branching ? 12 : 24)

export default function RouteView({ segments, label }: Props) {
    const branching = segments.length > 1

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
            {segments.map((seg, i) => {
                const last = i === segments.length - 1
                return (
                    <div key={seg.steps[0].id} style={{ position: 'relative', paddingLeft: branching ? BRANCH_INDENT : 0 }}>
                        {/* 縦線: 最後の枝以外は、この枝(続きの分岐も含む)の下端から次の枝まで通す */}
                        {branching && !last && <span aria-hidden style={branchVerticalStyle(-GAP)} />}
                        <Chain steps={seg.steps} label={label} elbow={branching ? (last ? 'last' : 'mid') : undefined}
                            trunkX={seg.branches.length > 0 ? branchIndent(branching) : undefined} />
                        {seg.branches.length > 0 && (
                            <div style={{ paddingLeft: branchIndent(branching) }}>
                                <RouteView segments={seg.branches} label={label} />
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
