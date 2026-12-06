import type { Kind, HitState, Position, Recipe } from './db'

// 絞り込み条件('' は「指定なし」)
export type Filter = {
    kind: Kind | ''
    starterMoveId: string
    hitState: HitState | ''
    position: Position | ''
    maxDrive: string // 'D○本以下' の ○。'' なら指定なし
    maxSa: string
    mastery: string  // '0'〜'3'。'' なら指定なし
    favorite: string // '1' ならお気に入りだけ
    tag: string      // タグの id。'' なら指定なし
}

export const emptyFilter: Filter = {
    kind: '',
    starterMoveId: '',
    hitState: '',
    position: '',
    maxDrive: '',
    maxSa: '',
    mastery: '',
    favorite: '',
    tag: '',
}

// レシピが条件に合うか(tagIds はそのレシピに付いているタグ)
export const matchesFilter = (r: Recipe, f: Filter, tagIds: string[] = []) =>
    (!f.kind || r.kind === f.kind) &&
    (!f.starterMoveId || r.starterMoveId === f.starterMoveId) &&
    (!f.hitState || r.hitState === f.hitState) &&
    (!f.position || r.position === f.position) &&
    (f.maxDrive === '' || r.driveCost <= Number(f.maxDrive)) &&
    (f.maxSa === '' || r.saCost <= Number(f.maxSa)) &&
    (f.mastery === '' || (r.mastery ?? 0) === Number(f.mastery)) &&
    (f.favorite === '' || r.isFavorite) &&
    (f.tag === '' || tagIds.includes(f.tag))

// 指定されている条件の数
export const countFilters = (f: Filter) => Object.values(f).filter(v => v !== '').length

// 何か条件が指定されているか
export const isFiltering = (f: Filter) => countFilters(f) > 0
