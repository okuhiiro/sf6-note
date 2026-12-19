import type { ReactNode } from 'react'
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

// 技と技の間の区切り(›)
const separatorStyle = {
    margin: '0 4px',
    opacity: 0.5,
    fontSize: 12,
    fontWeight: 700,
}

const GAP = 4                  // 枝と枝の間の隙間

// 手順を分岐つきで表示する。技は1つずつ枠で囲み、› で区切る
//   [5LK] › [5LP]
//     ├─ [623HP]
//     └─ [236HP] › [j.PP] › [214214P]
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
                        {/* 技の並び。技は線の右側の中だけで折り返し、2行目も1行目の技にそろえる */}
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                            {seg.steps.map((s, idx) => (
                                <span key={s.id} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                    {/* 1つ目の技の左に、横線(最後の枝は上からの縦線とつないだ └ の形) */}
                                    {branching && idx === 0 && <span aria-hidden style={branchElbowStyle(last)} />}
                                    <span style={isNoteOnly(s) ? { ...stepStyle, ...noteStepStyle } : stepStyle}>{label(s)}</span>
                                    {idx < seg.steps.length - 1 && <span style={separatorStyle}>›</span>}
                                </span>
                            ))}
                        </div>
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
