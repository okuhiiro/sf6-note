import type { Kind, HitState, Position } from './db'

export const KIND_LABEL: Record<Kind, string> = {
    combo: 'コンボ',
    link: '連携',
    setplay: 'セットプレイ',
}

export const HIT_LABEL: Record<HitState, string> = {
    normal: '通常ヒット',
    counter: 'カウンター',
    punishCounter: 'パニッシュカウンター',
}

export const POSITION_LABEL: Record<Position, string> = {
    center: '中央',
    nearCorner: '端付近',
    corner: '画面端',
}