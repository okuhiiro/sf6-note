import type { Kind, Contact, Position, Recipe } from './db'

// 絞り込み条件
//   一覧の項目(種別・始動技など): 選んだもののどれかに当てはまれば OK(OR)。空なら指定なし
//   ゲージ: '◯本以下' の ◯。'' なら指定なし
//   項目どうしは、すべてに当てはまるものだけ残す(AND)
export type Filter = {
    kind: Kind[]
    starterMoveId: string[]
    contact: Contact[]
    position: Position[]
    maxDrive: string
    maxSa: string
    mastery: string[] // '0'〜'3'
    tag: string[]     // タグの id
}

// 複数選べる項目の名前
export type ListKey = 'kind' | 'starterMoveId' | 'contact' | 'position' | 'mastery' | 'tag'

export const emptyFilter: Filter = {
    kind: [],
    starterMoveId: [],
    contact: [],
    position: [],
    maxDrive: '',
    maxSa: '',
    mastery: [],
    tag: [],
}

// 何も選んでいなければ OK、選んでいれば、そのどれかと同じなら OK
const anyOf = <T,>(selected: T[], value: T) => selected.length === 0 || selected.includes(value)

// レシピが条件に合うか
//   tagIds: そのレシピに付いているタグ
//   starterIds: 始動技として使える技(先頭の手順の技と、その OR の技)
export const matchesFilter = (r: Recipe, f: Filter, { tagIds, starterIds }: { tagIds: string[]; starterIds: string[] }) =>
    anyOf(f.kind, r.kind) &&
    (f.starterMoveId.length === 0 || f.starterMoveId.some(id => starterIds.includes(id))) &&
    (f.contact.length === 0 || f.contact.some(c => r.contacts.includes(c))) && // レシピの当たり方のどれかが合えば OK
    anyOf(f.position, r.position) &&
    (f.maxDrive === '' || r.driveCost <= Number(f.maxDrive)) &&
    (f.maxSa === '' || r.saCost <= Number(f.maxSa)) &&
    anyOf(f.mastery, String(r.mastery ?? 0)) &&
    (f.tag.length === 0 || f.tag.some(t => tagIds.includes(t)))

// 条件が指定されているか(一覧の項目は1つ以上選んでいるか)
const isSet = (v: string | string[]) => (Array.isArray(v) ? v.length > 0 : v !== '')

// 指定されている項目の数
export const countFilters = (f: Filter) => Object.values(f).filter(isSet).length

// 何か条件が指定されているか
export const isFiltering = (f: Filter) => countFilters(f) > 0
