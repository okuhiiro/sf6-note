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
}

// レシピが条件に合うか
export const matchesFilter = (r: Recipe, f: Filter) =>
    (!f.kind || r.kind === f.kind) &&
    (!f.starterMoveId || r.starterMoveId === f.starterMoveId) &&
    (!f.hitState || r.hitState === f.hitState) &&
    (!f.position || r.position === f.position) &&
    (f.maxDrive === '' || r.driveCost <= Number(f.maxDrive)) &&
    (f.maxSa === '' || r.saCost <= Number(f.maxSa)) &&
    (f.mastery === '' || (r.mastery ?? 0) === Number(f.mastery)) &&
    (f.favorite === '' || r.isFavorite)

// 何か条件が指定されているか
export const isFiltering = (f: Filter) => Object.values(f).some(v => v !== '')
