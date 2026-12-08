import { useState } from 'react'
import type { Move, MoveCategory } from './db'
import { CATEGORY_LABEL } from './labels'

type Tab = 'frequent' | MoveCategory | 'other'

// 長い文字はボタンからはみ出さないように「…」で省略する
const ellipsis = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const

type Props = {
    moves: Move[]       // 技マスタ(公式の順番)
    frequent: Move[]    // よく使う技(使った回数の多い順)
    value: string       // 今選ばれている技の id('' なら未選択)
    disabledIds?: string[] // 選べない技の id(OR の技を選ぶとき、その手順で選択済みの技)
    onSelect: (moveId: string) => void
    onClose: () => void
}

// 技を選ぶパネル: 分類タブ + 技のボタン一覧 + 検索
export default function MovePicker({ moves, frequent, value, disabledIds = [], onSelect, onClose }: Props) {
    const current = moves.find(m => m.id === value)
    const hasOther = moves.some(m => !m.category)

    // 最初に開くタブ: 選択中の技の分類 → よく使う → 通常技
    const [tab, setTab] = useState<Tab>(
        current ? current.category ?? 'other' : frequent.length > 0 ? 'frequent' : 'normal',
    )
    const [query, setQuery] = useState('')

    const tabs: { key: Tab; label: string }[] = [
        ...(frequent.length > 0 ? [{ key: 'frequent' as const, label: 'よく使う' }] : []),
        ...Object.entries(CATEGORY_LABEL).map(([key, label]) => ({ key: key as MoveCategory, label })),
        ...(hasOther ? [{ key: 'other' as const, label: 'その他' }] : []),
    ]

    // 検索中は分類に関係なく、表記か技名に含まれる技を出す
    const q = query.trim().toLowerCase()
    const list = q
        ? moves.filter(m => m.notation.toLowerCase().includes(q) || m.name.toLowerCase().includes(q))
        : tab === 'frequent'
            ? frequent
            : moves.filter(m => (m.category ?? 'other') === tab)

    return (
        <div style={{ border: '1px solid #8886', borderRadius: 8, padding: 8, display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', gap: 4 }}>
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="表記・技名で検索(例: 236)"
                    style={{ flex: 1, minWidth: 0 }} />
                <button onClick={onClose}>閉じる</button>
            </div>

            {!q && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {tabs.map(t => (
                        <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key}
                            style={{ fontWeight: tab === t.key ? 700 : 400, opacity: tab === t.key ? 1 : 0.7 }}>
                            {t.label}
                        </button>
                    ))}
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 4 }}>
                {list.map(m => (
                    <button key={m.id} onClick={() => onSelect(m.id)} title={`${m.notation} ${m.name}`}
                        disabled={disabledIds.includes(m.id)}
                        style={{
                            minHeight: 44,
                            minWidth: 0,
                            padding: '4px 6px',
                            textAlign: 'left',
                            outline: m.id === value ? '2px solid currentColor' : undefined,
                        }}>
                        <div style={{ fontWeight: 700, fontSize: 14, ...ellipsis }}>{m.notation}</div>
                        <div style={{ fontSize: 11, opacity: 0.7, ...ellipsis }}>
                            {m.name}
                        </div>
                    </button>
                ))}
                {list.length === 0 && <span style={{ fontSize: 13, opacity: 0.7 }}>該当する技がありません</span>}
            </div>
        </div>
    )
}
