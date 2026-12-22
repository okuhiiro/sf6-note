import { useState } from 'react'
import { moveNotation, type Move, type MoveCategory } from './db'
import { CATEGORY_LABEL } from './labels'

type Tab = MoveCategory | 'other' | 'recipe'

// 長い表記・技名は「…」で切らずに折り返して全部出す(スマホではマウスを乗せた説明が出ないため)
const wrap = { overflowWrap: 'anywhere' } as const

// 参照先の候補のレシピ。detail は同じようなタイトルを見分けるための説明、disabled は選べないもの
export type RecipeOption = { id: string; title: string; detail: string; disabled: boolean }

type Props = {
    moves: Move[]       // 技マスタ(公式の順番)
    value: string       // 今選ばれている技の id('' なら未選択)
    disabledIds?: string[] // 選べない技の id(OR の技を選ぶとき、その手順で選択済みの技)
    onSelect: (moveId: string) => void
    onClose: () => void
    // 渡されたら「レシピ」のタブを出して、技のかわりに他のレシピも選べるようにする
    recipes?: {
        options: RecipeOption[]
        value: string   // 今参照しているレシピの id('' ならなし)
        onSelect: (recipeId: string) => void
    }
}

// 技を選ぶパネル: 分類タブ + 技のボタン一覧
export default function MovePicker({ moves, value, disabledIds = [], onSelect, onClose, recipes }: Props) {
    const current = moves.find(m => m.id === value)
    const hasOther = moves.some(m => !m.category)

    // 最初に開くタブ: 参照中ならレシピ。そうでなければ選択中の技の分類、なければ通常技
    const [tab, setTab] = useState<Tab>(recipes?.value ? 'recipe' : current ? current.category ?? 'other' : 'normal')

    const tabs: { key: Tab; label: string }[] = [
        ...Object.entries(CATEGORY_LABEL).map(([key, label]) => ({ key: key as MoveCategory, label })),
        ...(hasOther ? [{ key: 'other' as const, label: 'その他' }] : []),
        ...(recipes ? [{ key: 'recipe' as const, label: 'レシピ' }] : []),
    ]

    // 選んでいる分類の技
    const list = moves.filter(m => (m.category ?? 'other') === tab)

    return (
        <div style={{ border: '1px solid #8886', borderRadius: 8, padding: 8, display: 'grid', gap: 8 }}>
            {/* 分類のタブと、右端に閉じるボタン */}
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {tabs.map(t => (
                    <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key}
                        style={{ fontWeight: tab === t.key ? 700 : 400, opacity: tab === t.key ? 1 : 0.7 }}>
                        {t.label}
                    </button>
                ))}
                <button onClick={onClose} style={{ marginLeft: 'auto' }}>閉じる</button>
            </div>

            {tab === 'recipe' && recipes ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 4 }}>
                    {recipes.options.map(o => (
                        <button key={o.id} onClick={() => recipes.onSelect(o.id)} disabled={o.disabled}
                            style={{
                                minHeight: 44,
                                padding: '4px 6px',
                                textAlign: 'left',
                                outline: o.id === recipes.value ? '2px solid currentColor' : undefined,
                            }}>
                            <div style={{ fontWeight: 700, fontSize: 14, ...wrap }}>{o.title}</div>
                            <div style={{ fontSize: 11, opacity: 0.7, lineHeight: 1.3, ...wrap }}>{o.detail}</div>
                        </button>
                    ))}
                    {recipes.options.length === 0 &&
                        <span style={{ fontSize: 13, opacity: 0.7 }}>レシピがありません</span>}
                </div>
            ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 4 }}>
                {list.map(m => (
                    <button key={m.id} onClick={() => onSelect(m.id)} title={`${moveNotation(m)} ${m.name}`}
                        disabled={disabledIds.includes(m.id)}
                        style={{
                            minHeight: 44,
                            minWidth: 0,
                            padding: '4px 6px',
                            textAlign: 'left',
                            // 同じ行のボタンは一番高いものにそろうので、中身は上に寄せる
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'flex-start',
                            outline: m.id === value ? '2px solid currentColor' : undefined,
                        }}>
                        <div style={{ fontWeight: 700, fontSize: 14, ...wrap }}>{moveNotation(m)}</div>
                        <div style={{ fontSize: 11, opacity: 0.7, lineHeight: 1.3, ...wrap }}>
                            {m.name}
                        </div>
                    </button>
                ))}
                {list.length === 0 && <span style={{ fontSize: 13, opacity: 0.7 }}>該当する技がありません</span>}
            </div>
            )}
        </div>
    )
}
