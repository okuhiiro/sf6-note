import { buildSeed, type SeedMove } from './buildSeed'

// アレックスの通常技(公式フレームデータ・変更リストより)
// - active は持続フレーム数(例: 4-5F → 2)
// - onHit がダウン(D)の技、ジャンプ攻撃の硬直・硬直差は数値がないため省略
export const ALEX_NORMALS: SeedMove[] = [
  // 立ち
  { notation: '5LP', name: '立ち弱P(クイックジャブ)', startup: 4, active: 2, recovery: 9, onHit: 5, onBlock: -1, damage: 300 },
  { notation: '5LK', name: '立ち弱K(ローキック)', startup: 6, active: 2, recovery: 13, onHit: 1, onBlock: -5, damage: 300 },
  { notation: '5MP', name: '立ち中P(ボディブロー)', startup: 7, active: 4, recovery: 17, onHit: 4, onBlock: 0, damage: 600 },
  { notation: '5MK', name: '立ち中K(ミドルキック)', startup: 9, active: 3, recovery: 19, onHit: 3, onBlock: -4, damage: 700 },
  { notation: '5HP', name: '立ち強P(フェイスクラッシャー)', startup: 12, active: 5, recovery: 19, onHit: 4, onBlock: -3, damage: 900 },
  { notation: '5HP(ホールド)', name: '立ち強P(ホールド)(フェイスクラッシャー)', startup: 23, active: 3, recovery: 22, onHit: 5, onBlock: 2, damage: 1000 },
  { notation: '5HK', name: '立ち強K(ロングキック)', startup: 16, active: 3, recovery: 23, onHit: 1, onBlock: -4, damage: 900 },
  { notation: '5HK(ホールド)', name: '立ち強K(ホールド)(ロングキック)', startup: 25, active: 3, recovery: 20, onBlock: 3, damage: 1000 },
  // しゃがみ
  { notation: '2LP', name: 'しゃがみ弱P(ロークロー)', startup: 5, active: 3, recovery: 8, onHit: 5, onBlock: -2, damage: 300 },
  { notation: '2LK', name: 'しゃがみ弱K(グランドロー)', startup: 5, active: 3, recovery: 11, onHit: 2, onBlock: -2, damage: 200 },
  { notation: '2MP', name: 'しゃがみ中P(地獄突き)', startup: 8, active: 2, recovery: 20, onHit: 1, onBlock: -2, damage: 600 },
  { notation: '2MK', name: 'しゃがみ中K(シンキック)', startup: 8, active: 3, recovery: 18, onHit: 4, onBlock: -2, damage: 600 },
  { notation: '2HP', name: 'しゃがみ強P(ビッグスワイプ)', startup: 9, active: 6, recovery: 22, onHit: -3, onBlock: -6, damage: 800 },
  { notation: '2HK', name: 'しゃがみ強K(ラウンドキック)', startup: 10, active: 3, recovery: 26, onBlock: -11, damage: 1000 },
  // ジャンプ
  { notation: 'j.LP', name: 'ジャンプ弱P(ハイジャブ)', startup: 5, active: 8, damage: 300 },
  { notation: 'j.LK', name: 'ジャンプ弱K(フライングニー)', startup: 6, active: 9, damage: 300 },
  { notation: 'j.MP', name: 'ジャンプ中P(フライングニーチョップ)', startup: 7, active: 4, damage: 700 },
  { notation: 'j.MK', name: 'ジャンプ中K(ニールキック)', startup: 8, active: 7, damage: 700 },
  { notation: 'j.HP', name: 'ジャンプ強P(スカイハンマー)', startup: 9, active: 6, damage: 800 },
  { notation: 'j.HK', name: 'ジャンプ強K(ドロップキック)', startup: 10, active: 7, damage: 800 },
]

// アレックスの特殊技(ブレイカー・スタンスと派生、コマンド特殊技、ターゲットコンボ)
// - [構え] = ブレイカー・スタンス中
export const ALEX_UNIQUE: SeedMove[] = [
  { notation: '2PP', name: 'ブレイカー・スタンス', damage: 0 },
  { notation: '[構え]6', name: 'ステップイン', damage: 0 },
  { notation: '[構え]4', name: 'ステップアウト', damage: 0 },
  { notation: '[構え]6LP', name: '弱 スラッシュエルボー', startup: 12, active: 4, recovery: 18, onHit: 3, onBlock: -1, damage: 1000 },
  { notation: '[構え]6MP', name: '中 スラッシュエルボー', startup: 15, active: 4, recovery: 18, onHit: 3, onBlock: -1, damage: 1000 },
  { notation: '[構え]6HP', name: '強 スラッシュエルボー', startup: 18, active: 4, recovery: 18, onHit: 3, onBlock: -1, damage: 1000 },
  { notation: '[構え]LP', name: 'パームコンタクト', startup: 4, active: 3, recovery: 9, onHit: 7, onBlock: 1, damage: 300 },
  { notation: '[構え]MP', name: 'ショルダーランチャー', startup: 7, active: 7, recovery: 17, onBlock: -6, damage: 800 },
  { notation: '[構え]HP', name: 'ヘビーラリアット', startup: 12, active: 3, recovery: 19, damage: 1000 },
  { notation: '[構え]HP(ホールド)', name: 'ヘビーラリアット(ホールド)', startup: 21, active: 3, recovery: 19, onHit: 6, onBlock: 5, damage: 1200 },
  { notation: '[構え]LK', name: 'タクティカルリープ', damage: 0 },
  { notation: '[構え]MK', name: 'エアスタンピート', startup: 30, active: 2, recovery: 17, onBlock: 2, damage: 1100 },
  { notation: '[構え]HK>HK', name: 'スイープコンビネーション', startup: 11, active: 3, recovery: 43, onBlock: -17, damage: 1200 },
  { notation: '[構え]LPLK', name: 'ハイパーリフト', startup: 5, active: 3, recovery: 23, damage: 1200 },
  { notation: '[構え]2LPLK', name: 'デンジャラスアプローチ', startup: 21, active: 3, recovery: 32, damage: 2000 },
  { notation: '6MP', name: 'チョップ', startup: 22, active: 2, recovery: 19, onHit: 3, onBlock: -3, damage: 800 },
  { notation: '4MK', name: 'オブリークスタンプ', startup: 7, active: 3, recovery: 15, onHit: 5, onBlock: 2, damage: 600 },
  { notation: 'j.2HP', name: 'フライングクロスチョップ', startup: 21, damage: 800 },
  { notation: '5MP>HP', name: 'パームストライク', startup: 15, active: 3, onBlock: -3, damage: 840 },
  { notation: '2LK>2HK', name: 'ツイストドロップ', startup: 15, active: 3, onBlock: -15, damage: 1000 },
]

// アレックスの必殺技
export const ALEX_SPECIALS: SeedMove[] = [
  { notation: '236LP', name: '弱 フラッシュアックス', startup: 13, active: 3, recovery: 21, onHit: 3, onBlock: -4, damage: 800 },
  { notation: '236MP', name: '中 フラッシュアックス', startup: 17, active: 4, recovery: 23, onBlock: -6, damage: 1000 },
  { notation: '236HP', name: 'フラッシュチョップ', startup: 26, active: 4, recovery: 19, onHit: 5, onBlock: 2, damage: 1100 },
  { notation: '236PP', name: 'OD フラッシュチョップ', startup: 15, active: 4, recovery: 25, onBlock: -4, damage: 1300 },
  { notation: '623LK', name: '弱 エアニースマッシュ', startup: 6, active: 8, recovery: 43, damage: 1200 },
  { notation: '623MK', name: '中 エアニースマッシュ', startup: 8, active: 9, recovery: 42, damage: 1400 },
  { notation: '623HK', name: '強 エアニースマッシュ', startup: 14, active: 8, recovery: 49, onBlock: -42, damage: 1500 },
  { notation: '623KK', name: 'OD エアニースマッシュ', startup: 10, active: 8, recovery: 53, onBlock: -46, damage: 1700 },
  { notation: '63214LP', name: '弱 パワーボム', startup: 9, active: 3, recovery: 50, damage: 2500 },
  { notation: '63214MP', name: '中 パワーボム', startup: 7, active: 3, recovery: 52, damage: 2500 },
  { notation: '63214HP', name: '強 パワーボム', startup: 5, active: 3, recovery: 54, damage: 2500 },
  { notation: '63214PP', name: 'OD パワーボム', startup: 5, active: 3, recovery: 54, damage: 2900 },
  { notation: '[背面]63214P', name: 'パワードロップ', startup: 5, active: 3, recovery: 54, damage: 2800 },
  { notation: '[背面]63214PP', name: 'OD パワードロップ', startup: 5, active: 3, recovery: 54, damage: 3000 },
  { notation: '[ODパワードロップ中]6', name: 'ハイパーボム', damage: 3200 },
]

// アレックスのスーパーアーツ
export const ALEX_SUPERS: SeedMove[] = [
  { notation: '236236K', name: 'SA1 レイジングスピアー', startup: 9, active: 5, recovery: 55, onBlock: -38, damage: 2000 },
  { notation: '214214P', name: 'SA2 スレッジクロスハンマー', startup: 13, active: 4, recovery: 50, onBlock: -29, damage: 3000 },
  { notation: '[ODパワードロップ中]PP', name: 'SA2 オメガウィングバスター', damage: 2800 },
  { notation: '236236P', name: 'SA3 ファイナルキャプチュード', startup: 12, active: 5, recovery: 53, onBlock: -38, damage: 4000 },
  { notation: '236236P(CA)', name: 'CA ファイナルキャプチュード', startup: 12, active: 5, recovery: 53, onBlock: -38, damage: 4500 },
]

// アレックスの通常投げ
export const ALEX_THROWS: SeedMove[] = [
  { notation: 'LPLK', name: 'アームロック', startup: 5, active: 3, recovery: 23, damage: 1200 },
  { notation: '4LPLK', name: 'ギロチンハンマー', startup: 5, active: 3, recovery: 23, damage: 1200 },
  { notation: '2LPLK', name: 'イリーガルキック', startup: 5, active: 3, recovery: 23, damage: 1300 },
]

// 共通システム
export const ALEX_SYSTEM: SeedMove[] = [
  { notation: '66', name: '前方ステップ' },
  { notation: '44', name: '後方ステップ' },
  { notation: 'HPHK', name: 'ドライブインパクト(レッグラリアート)', startup: 26, active: 2, recovery: 35, onBlock: -3, damage: 800 },
  { notation: '6HPHK(ガード中)', name: '[ガード時]ドライブリバーサル(ヘッドバット)', startup: 20, active: 3, recovery: 26, onBlock: -6, damage: 500 },
  { notation: '6HPHK(起き上がり)', name: '[起き上がり時]ドライブリバーサル(ヘッドバット)', startup: 18, active: 3, recovery: 26, onBlock: -6, damage: 500 },
  { notation: 'MPMK', name: 'ドライブパリィ', startup: 1, active: 12, recovery: 33 },
  { notation: 'PDR', name: 'パリィドライブラッシュ' },
  { notation: 'DRC', name: 'キャンセルドライブラッシュ' },
]

export const ALEX_NOTES: Record<string, string[]> = {
  // 通常技
  '5LP': ['連打キャンセル対応', '始動補正20%'],
  '5LK': ['始動補正20%'],
  '5HP': ['始動補正10%', '16F以上ホールドで性質変化'],
  '5HP(ホールド)': ['始動補正20%', 'パニッシュカウンター時+13F'],
  '5HK': ['始動補正15%', 'パニッシュカウンター時+23F', '16F以上ホールドで性質変化'],
  '5HK(ホールド)': ['ヒット時ダウン', '始動補正15%'],
  '2LP': ['連打キャンセル対応', '始動補正20%'],
  '2LK': ['連打キャンセル対応', '始動補正20%'],
  '2MP': ['空振り時硬直4F増加', '持続1F目からドライブインパクトでキャンセル可'],
  '2MK': ['始動補正20%'],
  '2HP': ['パニッシュカウンター時吹き飛びダウン', '強制立ち効果', 'ブレイカー・スタンスへキャンセル可'],
  '2HK': ['ヒット時ダウン', 'ヒット時のみブレイカー・スタンスへ移行可', 'パニッシュカウンター時ハードノックダウン'],
  'j.LK': ['めくり性能'],
  'j.MP': ['空中ヒット時吹き飛びダウン', 'フライングクロスチョップでキャンセル可'],
  // 特殊技
  '2PP': ['全体18F', '18F目から各種派生技にキャンセル可'],
  '[構え]6': ['ブレイカー・スタンス中に6', '全体28F', '1F目からスラッシュエルボー、18F目からタクティカルリープ等にキャンセル可'],
  '[構え]4': ['ブレイカー・スタンス中に4', '全体31F'],
  '[構え]6LP': ['ブレイカー・スタンス/ステップイン中に6+弱P', '始動補正20%', 'カウンター/パニッシュカウンター時吹き飛びダウン'],
  '[構え]6MP': ['ブレイカー・スタンス/ステップイン中に6+中P', '始動補正20%', 'カウンター/パニッシュカウンター時吹き飛びダウン'],
  '[構え]6HP': ['ブレイカー・スタンス/ステップイン中に6+強P', '始動補正20%', 'カウンター/パニッシュカウンター時吹き飛びダウン'],
  '[構え]LP': ['ブレイカー・スタンス中に弱P', '連打キャンセル対応', '始動補正20%', '15F目から各種派生技にキャンセル可'],
  '[構え]MP': ['ブレイカー・スタンス中に中P', 'ヒット時打ち上げ', 'カウンター/パニッシュカウンター時ムーンフォールに派生'],
  '[構え]HP': ['ブレイカー・スタンス中に強P', '始動補正20%', 'ボタンホールド時6F〜アーマー判定'],
  '[構え]HP(ホールド)': ['ブレイカー・スタンス中に強P(ホールド)', '6F〜アーマー判定', 'カウンター/パニッシュカウンター時背面やられ'],
  '[構え]LK': ['ブレイカー・スタンス中に弱K', '全体39F', '前方に低めのジャンプ(ジャンプ攻撃可)'],
  '[構え]MK': ['ブレイカー・スタンス中に中K', '中段', '9-30F 空中判定', '始動補正20%', 'パニッシュカウンター時床バウンド'],
  '[構え]HK>HK': ['ブレイカー・スタンス中に強K>強K', '下段・2段(600+600)', '地上カウンター/パニッシュカウンター時フライングスープレックスに派生'],
  '[構え]LPLK': ['ブレイカー・スタンス中に近距離で弱P+弱K', '投げ', '即時補正20%'],
  '[構え]2LPLK': ['ブレイカー・スタンス中に2+弱P+弱K', '投げ(立ち状態のみ)', '3F目〜持続終了まで飛び道具無敵'],
  '6MP': ['中段'],
  '4MK': ['背面ヒット時コラプス・ドライバーに派生'],
  'j.2HP': ['前ジャンプ中に2+強P', '持続 21F-着地まで、硬直 着地後36'],
  '5MP>HP': ['ヒット時のみブレイカー・スタンスに派生可', '即時補正30%'],
  '2LK>2HK': ['下段', 'ヒット時ダウン'],
  // 必殺技
  '236LP': ['始動補正20%', 'コンボ補正20%'],
  '236MP': ['ヒット時ダウン', 'ヒット時ブレイカー・スタンスへ移行可'],
  '236HP': ['ヒット時背面やられを誘発'],
  '236PP': ['ヒット時ダウン', '飛び道具相殺判定あり'],
  '623LK': ['1-10F 対空無敵', '空中専用(地上ヒットしない)'],
  '623MK': ['1-16F 対空無敵', '空中専用(地上ヒットしない)'],
  '623HK': ['1-21F 対空無敵', '地上ヒット可'],
  '623KK': ['1-17F 対空無敵', '地上ヒット可'],
  '63214LP': ['近距離で', '投げ'],
  '63214MP': ['近距離で', '投げ'],
  '63214HP': ['近距離で', '投げ'],
  '63214PP': ['近距離で', '投げ'],
  '[背面]63214P': ['背面から近距離で', '投げ'],
  '[背面]63214PP': ['背面から近距離で', '投げ', 'パニッシュカウンター時Dゲージ減少量11000'],
  '[ODパワードロップ中]6': ['ODパワードロップ中に6'],
  // スーパーアーツ
  '236236K': ['1-8F 打撃・投げに対して無敵', '最低保障ダメージ30%'],
  '214214P': ['1-6F 完全無敵', '始動補正50%', 'コンボ補正20%', '最低保障ダメージ40%'],
  '[ODパワードロップ中]PP': ['ODパワードロップ中にPP', '最低保障ダメージ40%'],
  '236236P': ['1-16F 完全無敵', '最低保障ダメージ50%'],
  '236236P(CA)': ['体力25%以下で', '1-16F 完全無敵', '最低保障ダメージ50%'],
  // 通常投げ
  'LPLK': ['近距離で(ニュートラルか前入れ)', 'パニッシュカウンター時: ダメージ2040、SAゲージ4000増加、ハードノックダウン'],
  '4LPLK': ['近距離で', 'パニッシュカウンター時: ダメージ2040、SAゲージ4000増加、ハードノックダウン'],
  '2LPLK': ['近距離で', 'パニッシュカウンター時: ダメージ2210、SAゲージ4000増加、ハードノックダウン'],
  // 共通システム
  '66': ['全体22F'],
  '44': ['全体23F', '1-15F 投げ無敵'],
  'HPHK': ['1-27F アーマー判定(2回)', 'パニッシュカウンターかアーマー成立後のヒットで、地上は膝崩れ・空中は吹き飛びダウン、SAゲージ3000増加'],
  '6HPHK(ガード中)': ['ガード中かドライブパリィ成立中に', 'リカバリアブルダメージ', '1-22F 完全無敵', 'ヒット時硬直5F増加'],
  '6HPHK(起き上がり)': ['起き上がり時に', 'リカバリアブルダメージ', '1-20F 完全無敵', 'ヒット時硬直5F増加'],
  'MPMK': ['4F目からドライブラッシュでキャンセル可', 'ボタンホールドでパリィの持続を延長可', '硬直部分はガードのみ可', '動作中は常に被パニッシュカウンター判定'],
  'PDR': ['ドライブパリィ中に66', '全体45F、暗転10F', '9F目から攻撃行動、24F目からパリィ以外の行動でキャンセル可'],
  'DRC': ['必殺技キャンセル可能な攻撃のヒット中に', '暗転9F', '10F目から攻撃行動、25F目からパリィ以外の行動でキャンセル可'],
}

export const ALEX_CANCEL: Record<string, string> = {
  '5LP': 'C', '5LK': 'C', '5MP': 'C', '5HP(ホールド)': 'C',
  '2LP': 'C', '2MP': 'C', '2HP': 'C', '2HK': '※',
  'j.MP': '※',
  '2PP': '※', '[構え]LP': 'C', '5MP>HP': '※',
  'MPMK': '※', 'PDR': '※', 'DRC': '※',
}

export const ALEX_SEED: SeedMove[] = buildSeed(
  {
    normal: ALEX_NORMALS,
    unique: ALEX_UNIQUE,
    special: ALEX_SPECIALS,
    super: ALEX_SUPERS,
    throw: ALEX_THROWS,
    system: ALEX_SYSTEM,
  },
  ALEX_CANCEL,
  ALEX_NOTES,
)
