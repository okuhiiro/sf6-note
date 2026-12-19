import { moveNotation, type Move, type Tag } from './db'
import { KIND_LABEL, CONTACT_LABEL, POSITION_LABEL, MASTERY_LABEL } from './labels'
import type { Filter, ListKey } from './filter'

type Props = {
    filter: Filter
    onChange: (f: Filter) => void
    starters: Move[] // 始動技の候補
    tags: Tag[]      // タグの候補(どこかのレシピに付いているもの)
}

type Option = { value: string; label: string; title?: string }

// 条件を指定しているものの見た目(色付き・太字)。指定なしのものは標準のまま
const activeStyle = {
    background: '#3a8ef040',
    border: '2px solid #3a8ef0',
    fontWeight: 700,
    color: 'inherit',
}

// 押して付け外しするボタン
const chipStyle = (on: boolean) => ({
    fontSize: 12,
    padding: '2px 8px',
    borderRadius: 12,
    color: 'inherit',
    ...(on ? activeStyle : { border: '1px solid #8886', background: 'transparent', fontWeight: 400 }),
})

const labelStyle = { fontSize: 12, opacity: 0.7, width: 52, flexShrink: 0 }
// 見出し + ボタン群。折り返したボタンは見出しの下に回り込まず、ボタン側でそろえる
const rowStyle = { display: 'flex', gap: 4, alignItems: 'baseline' }
const chipsStyle = { display: 'flex', gap: 4, flexWrap: 'wrap' as const, alignItems: 'center', flex: 1, minWidth: 0 }

const fromLabels = (labels: Record<string, string>): Option[] =>
    Object.entries(labels).map(([value, label]) => ({ value, label }))

// 各項目の中は複数選べて「どれか」(OR)、項目どうしは「すべて」(AND)
export default function RecipeFilter({ filter, onChange, starters, tags }: Props) {
    // 一覧の項目で、1つ付け外しする
    const toggle = (key: ListKey, value: string) => {
        const list = filter[key] as string[]
        onChange({ ...filter, [key]: list.includes(value) ? list.filter(v => v !== value) : [...list, value] })
    }

    // 1項目分のボタンの列
    const row = (title: string, key: ListKey, options: Option[]) => (
        <div style={rowStyle}>
            <span style={labelStyle}>{title}</span>
            <div style={chipsStyle}>
                {options.map(o => {
                    const on = (filter[key] as string[]).includes(o.value)
                    return (
                        <button key={o.value} onClick={() => toggle(key, o.value)} aria-pressed={on} title={o.title}
                            style={chipStyle(on)}>
                            {o.label}
                        </button>
                    )
                })}
            </div>
        </div>
    )

    return (
        <div style={{ display: 'grid', gap: 6, margin: '0 0 12px' }}>
            {row('種別', 'kind', fromLabels(KIND_LABEL))}
            {starters.length > 0 && row('始動技', 'starterMoveId',
                starters.map(m => ({ value: m.id, label: moveNotation(m), title: m.name })))}
            {row('当たり方', 'contact', fromLabels(CONTACT_LABEL))}
            {row('位置', 'position', fromLabels(POSITION_LABEL))}
            {row('習得度', 'mastery', fromLabels(MASTERY_LABEL))}
            {tags.length > 0 && row('タグ', 'tag', tags.map(t => ({ value: t.id, label: `#${t.name}` })))}

            {/* ゲージは「◯本以下」のしきい値なので1つだけ選ぶ */}
            <div style={rowStyle}>
                <span style={labelStyle}>ゲージ</span>
                <div style={chipsStyle}>
                    <select value={filter.maxDrive} onChange={e => onChange({ ...filter, maxDrive: e.target.value })}
                        aria-label="Dゲージ" style={filter.maxDrive !== '' ? activeStyle : undefined}>
                        <option value="">Dゲージ: 指定なし</option>
                        {[0, 1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>Dゲージ: {n}本以下</option>)}
                    </select>
                    <select value={filter.maxSa} onChange={e => onChange({ ...filter, maxSa: e.target.value })}
                        aria-label="SA" style={filter.maxSa !== '' ? activeStyle : undefined}>
                        <option value="">SA: 指定なし</option>
                        {[0, 1, 2, 3].map(n => <option key={n} value={n}>SA: {n}本以下</option>)}
                    </select>
                </div>
            </div>
        </div>
    )
}
