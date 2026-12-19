import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Step } from './db'
import { isNoteOnly, type Segment } from './stepTree'
import { BRANCH_INDENT, branchElbowStyle, branchVerticalStyle } from './branchLine'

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

// 手順が下の行に回るとき、行と行の間に置く ↓(→の代わり)。1行まるごと使う
const downStyle = {
    flexBasis: '100%',
    paddingLeft: 8,
    opacity: 0.7,
    fontSize: 16,
    fontWeight: 700,
    lineHeight: 1.2,
}

// 手順の並びの、1行ぶんの並べ方
const chainStyle = { display: 'flex', alignItems: 'center', flexWrap: 'wrap' as const }

const GAP = 4                  // 枝と枝の間の隙間

// 1本の道の手順の並び。技は線の右側の中だけで折り返し、2行目も1行目の技にそろえる。
// 次の手順が下の行に回るところは、→ のかわりに、行と行の間に ↓ だけの行を入れる。
//
// 折り返しの位置は、見えない複製(→ だけで並べたもの)の位置を測って調べる。
// 実際の表示に ↓ の行を入れると、そこで必ず改行されて「収まるようになった」ことが測れなくなるため。
// 画面の幅や文字の長さが変わるたびに測り直す
function Chain({ steps, label, elbow }: { steps: Step[]; label: Props['label']; elbow?: 'mid' | 'last' }) {
    const ghostRef = useRef<HTMLDivElement>(null)
    const [wraps, setWraps] = useState<boolean[]>([])

    // wraps[i]: i 番目の次の手順が、i 番目より下の行にあるか
    useLayoutEffect(() => {
        const ghost = ghostRef.current
        if (!ghost) return
        const measure = () => {
            const rects = Array.from(ghost.children).map(c => c.getBoundingClientRect())
            const next = rects.map((r, i) => i < rects.length - 1 && rects[i + 1].top >= r.bottom - 1)
            setWraps(prev => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next))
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
            <span style={isNoteOnly(s) ? { ...stepStyle, ...noteStepStyle } : stepStyle}>{label(s)}</span>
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
                    const wrapped = wraps[idx]
                    const items = [unit(s, idx, idx < steps.length - 1 && !wrapped, true)]
                    if (wrapped) items.push(<span key={`${s.id}-down`} aria-hidden style={downStyle}>↓</span>)
                    return items
                })}
            </div>
        </div>
    )
}

// 手順を分岐つきで表示する。技は1つずつ枠で囲み、→ で区切る(下の行に回るときは ↓ の行)
//   [5LK] → [5LP]
//     ├─ [623HP]
//     └─ [236HP] → [j.PP] → [214214P]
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
                        <Chain steps={seg.steps} label={label} elbow={branching ? (last ? 'last' : 'mid') : undefined} />
                        {seg.branches.length > 0 && (
                            <div style={{ paddingLeft: branching ? 12 : 24, marginTop: GAP }}>
                                <RouteView segments={seg.branches} label={label} />
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
