import type { Step } from './db'
import type { Segment } from './stepTree'

type Props = {
    segments: Segment[]
    label: (s: Step) => string
}

// 手順を分岐つきで表示する
//   5LK > 5LP
//     ├ 623HP
//     └ 236HP > j.PP > 214214P
export default function RouteView({ segments, label }: Props) {
    const branching = segments.length > 1
    return (
        <>
            {segments.map((seg, i) => (
                <div key={seg.steps[0].id}>
                    <div>
                        {branching && (
                            <span style={{ opacity: 0.6 }}>{i === segments.length - 1 ? '└ ' : '├ '}</span>
                        )}
                        {seg.steps.map(label).join(' > ')}
                    </div>
                    {seg.branches.length > 0 && (
                        <div style={{ paddingLeft: branching ? 32 : 16 }}>
                            <RouteView segments={seg.branches} label={label} />
                        </div>
                    )}
                </div>
            ))}
        </>
    )
}
