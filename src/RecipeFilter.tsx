import type { Move, Tag } from './db'
import { KIND_LABEL, HIT_LABEL, POSITION_LABEL, MASTERY_LABEL } from './labels'
import { emptyFilter, isFiltering, type Filter } from './filter'

type Props = {
    filter: Filter
    onChange: (f: Filter) => void
    starters: Move[] // 始動技の候補
    tags: Tag[]      // タグの候補(どこかのレシピに付いているもの)
}

export default function RecipeFilter({ filter, onChange, starters, tags }: Props) {
    // 1つの条件だけを書き換える
    const set = <K extends keyof Filter>(key: K, value: Filter[K]) =>
        onChange({ ...filter, [key]: value })

    return (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '16px 0 8px' }}>
            <select value={filter.kind} onChange={e => set('kind', e.target.value as Filter['kind'])}>
                <option value="">種別: すべて</option>
                {Object.entries(KIND_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>

            <select value={filter.starterMoveId} onChange={e => set('starterMoveId', e.target.value)}
                style={{ maxWidth: '100%' }}>
                <option value="">始動技: すべて</option>
                {starters.map(m => <option key={m.id} value={m.id}>{m.notation} {m.name}</option>)}
            </select>

            <select value={filter.hitState} onChange={e => set('hitState', e.target.value as Filter['hitState'])}>
                <option value="">ヒット: すべて</option>
                {Object.entries(HIT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>

            <select value={filter.position} onChange={e => set('position', e.target.value as Filter['position'])}>
                <option value="">位置: すべて</option>
                {Object.entries(POSITION_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>

            <select value={filter.maxDrive} onChange={e => set('maxDrive', e.target.value)}>
                <option value="">Dゲージ: 指定なし</option>
                {[0, 1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>D{n}本以下</option>)}
            </select>

            <select value={filter.maxSa} onChange={e => set('maxSa', e.target.value)}>
                <option value="">SA: 指定なし</option>
                {[0, 1, 2, 3].map(n => <option key={n} value={n}>SA{n}本以下</option>)}
            </select>

            <select value={filter.mastery} onChange={e => set('mastery', e.target.value)}>
                <option value="">習得度: すべて</option>
                {Object.entries(MASTERY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>

            {tags.length > 0 && (
                <select value={filter.tag} onChange={e => set('tag', e.target.value)} style={{ maxWidth: '100%' }}>
                    <option value="">タグ: すべて</option>
                    {tags.map(t => <option key={t.id} value={t.id}>#{t.name}</option>)}
                </select>
            )}

            <button onClick={() => set('favorite', filter.favorite ? '' : '1')} aria-pressed={filter.favorite === '1'}
                style={{ fontWeight: filter.favorite ? 700 : 400 }}>
                {filter.favorite ? '★ お気に入りのみ' : '☆ お気に入りのみ'}
            </button>

            <button onClick={() => onChange(emptyFilter)} disabled={!isFiltering(filter)}>クリア</button>
        </div>
    )
}
