import type { Kind, Contact, Position, MoveCategory, Mastery, Purpose } from './db'

export const KIND_LABEL: Record<Kind, string> = {
    combo: 'コンボ',
    link: '連携',
    setplay: 'セットプレイ',
}

export const CONTACT_LABEL: Record<Contact, string> = {
    normal: '通常ヒット',
    counter: 'カウンター',
    punishCounter: 'パニッシュカウンター',
    guard: 'ガード',
}

export const POSITION_LABEL: Record<Position, string> = {
    center: '中央',
    nearCorner: '端付近',
    corner: '画面端',
}

// 技の分類(この順番でタブを並べる)
export const CATEGORY_LABEL: Record<MoveCategory, string> = {
    normal: '通常技',
    unique: '特殊技',
    special: '必殺技',
    super: 'SA',
    throw: '投げ',
    system: 'システム',
}

// 立ち回りでの技の用途(この順番でタブを並べる)
export const PURPOSE_LABEL: Record<Purpose, string> = {
    sashi: '差し',
    oki: '置き',
    whiffPunish: '差し返し',
    antiAir: '対空',
}

// 習得度
export const MASTERY_LABEL: Record<Mastery, string> = {
    0: '未着手',
    1: '練習中',
    2: 'トレモ安定',
    3: '実戦投入',
}
