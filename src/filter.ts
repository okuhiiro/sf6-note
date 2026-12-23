import type { Kind, Contact, Position, Recipe } from './db'

// 絞り込み条件
//   タイトル: 入力した文字を含んでいれば OK(部分一致)。空なら指定なし
//   一覧の項目(種別・始動技など): 選んだもののどれかに当てはまれば OK(OR)。空なら指定なし
//   ピン付きのみ: オンなら、ピンを付けたレシピだけ。オフなら指定なし
//   項目どうしは、すべてに当てはまるものだけ残す(AND)
export type Filter = {
    title: string
    pinnedOnly: boolean
    kind: Kind[]
    starterMoveId: string[]
    contact: Contact[]
    position: Position[]
    mastery: string[] // '0'〜'3'
    tag: string[]     // タグの id
}

// 複数選べる項目の名前
export type ListKey = 'kind' | 'starterMoveId' | 'contact' | 'position' | 'mastery' | 'tag'

export const emptyFilter: Filter = {
    title: '',
    pinnedOnly: false,
    kind: [],
    starterMoveId: [],
    contact: [],
    position: [],
    mastery: [],
    tag: [],
}

// 何も選んでいなければ OK、選んでいれば、そのどれかと同じなら OK
const anyOf = <T,>(selected: T[], value: T) => selected.length === 0 || selected.includes(value)

// 大文字と小文字、全角と半角の違いをなくす(例: ２ｍｐ → 2mp)
const normalize = (s: string) => s.normalize('NFKC').toLowerCase()

// 入力した文字を含んでいれば OK(前後の空白は無視する。空なら、どれも OK になる)
const contains = (value: string, input: string) => normalize(value).includes(normalize(input).trim())

// レシピが条件に合うか
//   tagIds: そのレシピに付いているタグ
//   starterIds: 始動技として使える技(先頭の手順の技と、その OR の技。先頭から分かれた枝のぶんも含む)
export const matchesFilter = (r: Recipe, f: Filter, { tagIds, starterIds }: { tagIds: string[]; starterIds: string[] }) =>
    contains(r.title, f.title) &&
    (!f.pinnedOnly || !!r.pinned) &&
    anyOf(f.kind, r.kind) &&
    (f.starterMoveId.length === 0 || f.starterMoveId.some(id => starterIds.includes(id))) &&
    (f.contact.length === 0 || f.contact.some(c => r.contacts.includes(c))) && // レシピの当たり方のどれかが合えば OK
    anyOf(f.position, r.position) &&
    anyOf(f.mastery, String(r.mastery)) &&
    (f.tag.length === 0 || f.tag.some(t => tagIds.includes(t)))

// 条件が指定されているか(一覧の項目は1つ以上選んでいるか、タイトルは空白以外を入力しているか、オン・オフの項目はオンか)
const isSet = (v: string | string[] | boolean) => {
    if (typeof v === 'boolean') return v
    return Array.isArray(v) ? v.length > 0 : v.trim() !== ''
}

// 指定されている項目の数
export const countFilters = (f: Filter) => Object.values(f).filter(isSet).length

// 何か条件が指定されているか
export const isFiltering = (f: Filter) => countFilters(f) > 0
