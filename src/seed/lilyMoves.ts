import type { Move } from '../db'

// リリーの通常技(公式フレームデータより)
// 出典: https://www.streetfighter.com/6/ja-jp/character/lily/frame (2026-12-05 取得)
// - active は持続フレーム数(例: 5-7F → 3)
// - onHit がダウン(D)の技、ジャンプ攻撃の硬直・硬直差は数値がないため省略
export type SeedMove = Omit<Move, 'id' | 'characterId' | 'createdAt' | 'updatedAt'>

export const LILY_NORMALS: SeedMove[] = [
  // 立ち
  { notation: '5LP', name: '立ち弱P(コンドルビーク)', startup: 5, active: 3, recovery: 8, onHit: 6, onBlock: -1, damage: 350 },
  { notation: '5LK', name: '立ち弱K(ストマックプレスキック)', startup: 4, active: 3, recovery: 8, onHit: 5, onBlock: -1, damage: 300 },
  { notation: '5MP', name: '立ち中P(タタンカホーン)', startup: 9, active: 4, recovery: 17, onHit: 1, onBlock: -4, damage: 800 },
  { notation: '5MK', name: '立ち中K(ロンリーキック)', startup: 7, active: 3, recovery: 15, onHit: 2, onBlock: -1, damage: 600 },
  { notation: '5HP', name: '立ち強P(メキシカンクロスホーン)', startup: 10, active: 3, recovery: 22, onHit: 0, onBlock: -5, damage: 900 },
  { notation: '5HK', name: '立ち強K(ヘビートラースキック)', startup: 14, active: 4, recovery: 21, onHit: 1, onBlock: -5, damage: 1000 },
  // しゃがみ
  { notation: '2LP', name: 'しゃがみ弱P(リリーショット)', startup: 6, active: 3, recovery: 8, onHit: 6, onBlock: -1, damage: 300 },
  { notation: '2LK', name: 'しゃがみ弱K(ロープレスキック)', startup: 5, active: 2, recovery: 12, onHit: 2, onBlock: -2, damage: 200 },
  { notation: '2MP', name: 'しゃがみ中P(ホーリーアース)', startup: 8, active: 3, recovery: 18, onHit: 1, onBlock: -3, damage: 700 },
  { notation: '2MK', name: 'しゃがみ中K(ヒールスライドキック)', startup: 9, active: 3, recovery: 18, onHit: 1, onBlock: -5, damage: 500 },
  { notation: '2HP', name: 'しゃがみ強P(ハンマーアクス)', startup: 10, active: 6, recovery: 22, onHit: 0, onBlock: -2, damage: 1000 },
  { notation: '2HK', name: 'しゃがみ強K(スコールキック)', startup: 11, active: 10, recovery: 24, onBlock: -12, damage: 900 },
  // ジャンプ
  { notation: 'j.LP', name: 'ジャンプ弱P(アローシュート)', startup: 5, active: 9, damage: 300 },
  { notation: 'j.LK', name: 'ジャンプ弱K(ビガーニーキック)', startup: 6, active: 6, damage: 300 },
  { notation: 'j.MP', name: 'ジャンプ中P(アングリーボウ)', startup: 9, active: 4, damage: 700 },
  { notation: 'j.MK', name: 'ジャンプ中K(デザートトゥーキック)', startup: 8, active: 5, damage: 500 },
  { notation: 'j.HP', name: 'ジャンプ強P(アズテックストライク)', startup: 10, active: 6, damage: 800 },
  { notation: 'j.HK', name: 'ジャンプ強K(アングリードロップキック)', startup: 11, active: 6, damage: 800 },
]

// リリーの特殊技(公式フレームデータより、公式の順番)
// - デザートストーム3段目のヒット時はダウン(D)のため onHit は省略
export const LILY_UNIQUE: SeedMove[] = [
  { notation: '3HP', name: 'スラストリッジ', startup: 25, active: 3, recovery: 18, onHit: 2, onBlock: -3, damage: 900 },
  { notation: '4HP', name: 'ホーンブレイク', startup: 14, active: 4, recovery: 18, onHit: 5, onBlock: -2, damage: 1000 },
  { notation: 'j.2HP', name: 'グレートスピン', startup: 9, active: 11, damage: 800 },
  { notation: 'j.MP>MP', name: 'ダブルアロー', startup: 10, active: 3, damage: 700 },
  { notation: '6HP', name: 'デザートストーム(1段目)', startup: 16, active: 2, recovery: 24, onHit: 2, onBlock: -4, damage: 900 },
  { notation: '6HP>HP', name: 'デザートストーム(2段目)', startup: 20, active: 2, recovery: 27, onHit: 0, onBlock: -9, damage: 500 },
  { notation: '6HP>HP>HP', name: 'デザートストーム(3段目)', startup: 20, active: 5, recovery: 39, onBlock: -23, damage: 800 },
]

// リリーの必殺技(公式の順番)
// - [風] = 風纏い版
// - 着地硬直を含む硬直(例: 20+着地後12)や「着地まで」の持続は数値にできないため省略
// - ヒット時ダウン(D)・投げのガード時は省略
export const LILY_SPECIALS: SeedMove[] = [
  { notation: '214LP', name: '弱 コンドルウィンド', startup: 19, active: 4, recovery: 25, onBlock: -8, damage: 900 },
  { notation: '214MP', name: '中 コンドルウィンド', startup: 23, active: 4, recovery: 25, onHit: 2, onBlock: -8, damage: 900 },
  { notation: '214HP', name: '強 コンドルウィンド', startup: 25, active: 4, recovery: 25, onBlock: -8, damage: 1100 },
  { notation: '214PP', name: 'OD コンドルウィンド', startup: 19, active: 4, recovery: 23, onBlock: -5, damage: 1200 },
  { notation: '236LK', name: '弱 コンドルスパイア', startup: 17, active: 13, recovery: 16, onBlock: -8, damage: 800 },
  { notation: '236MK', name: '中 コンドルスパイア', startup: 21, active: 13, recovery: 16, onBlock: -8, damage: 900 },
  { notation: '236HK', name: '強 コンドルスパイア', startup: 25, active: 13, recovery: 16, onBlock: -8, damage: 1000 },
  { notation: '236LK+MK', name: 'OD 弱 コンドルスパイア', startup: 15, active: 13, recovery: 13, onBlock: -8, damage: 1000 },
  { notation: '236MK+HK', name: 'OD 強 コンドルスパイア', startup: 15, active: 13, recovery: 13, onBlock: -8, damage: 1000 },
  { notation: '[風]236LK', name: '[風纏い]弱 コンドルスパイア', startup: 9, active: 29, recovery: 14, onBlock: 1, damage: 1000 },
  { notation: '[風]236MK', name: '[風纏い]中 コンドルスパイア', startup: 13, active: 29, recovery: 14, onBlock: 1, damage: 1100 },
  { notation: '[風]236HK', name: '[風纏い]強 コンドルスパイア', startup: 17, active: 29, recovery: 14, onBlock: 1, damage: 1200 },
  { notation: '[風]236LK+MK', name: '[風纏い]OD 弱 コンドルスパイア', startup: 9, active: 24, recovery: 14, onBlock: 2, damage: 1200 },
  { notation: '[風]236MK+HK', name: '[風纏い]OD 強 コンドルスパイア', startup: 9, active: 24, recovery: 14, onBlock: 2, damage: 1200 },
  { notation: '623LP', name: '弱 トマホークバスター', startup: 6, active: 11, onBlock: -27, damage: 900 },
  { notation: '623MP', name: '中 トマホークバスター', startup: 8, active: 12, onBlock: -32, damage: 1000 },
  { notation: '623HP', name: '強 トマホークバスター', startup: 10, active: 14, onBlock: -35, damage: 1200 },
  { notation: '623PP', name: 'OD トマホークバスター', startup: 6, active: 12, onBlock: -35, damage: 1400 },
  { notation: '[風]623LP', name: '[風纏い]弱 トマホークバスター', startup: 4, active: 13, onBlock: -25, damage: 1000 },
  { notation: '[風]623MP', name: '[風纏い]中 トマホークバスター', startup: 6, onBlock: -30, damage: 1200 },
  { notation: '[風]623HP', name: '[風纏い]強 トマホークバスター', startup: 8, active: 16, onBlock: -33, damage: 1400 },
  { notation: '[風]623PP', name: '[風纏い]OD トマホークバスター', startup: 4, active: 14, onBlock: -35, damage: 1600 },
  { notation: 'j.PP', name: 'コンドルダイブ', startup: 12, onBlock: -24, damage: 800 },
  { notation: 'j.PPP', name: 'OD コンドルダイブ', startup: 12, onBlock: -24, damage: 1400 },
  { notation: '[風]j.PP', name: '[風纏い]コンドルダイブ', startup: 12, onBlock: -23, damage: 1000 },
  { notation: '[風]j.PPP', name: '[風纏い]OD コンドルダイブ', startup: 12, onBlock: -23, damage: 1600 },
  { notation: '360LP', name: '弱 メキシカンタイフーン', startup: 5, active: 3, recovery: 53, damage: 2000 },
  { notation: '360MP', name: '中 メキシカンタイフーン', startup: 5, active: 3, recovery: 53, damage: 2400 },
  { notation: '360HP', name: '強 メキシカンタイフーン', startup: 5, active: 3, recovery: 53, damage: 2800 },
  { notation: '360PP', name: 'OD メキシカンタイフーン', startup: 5, active: 3, recovery: 53, damage: 2900 },
]

// リリーのスーパーアーツ(公式の順番)
export const LILY_SUPERS: SeedMove[] = [
  { notation: '236236P', name: 'SA1 ブリージングホーク', startup: 10, active: 38, recovery: 54, onBlock: -36, damage: 2200 },
  { notation: '236236K', name: 'SA2 サンダーバード', startup: 9, active: 33, onBlock: -60, damage: 2600 },
  { notation: '[風]236236K', name: '[風纏い]SA2 サンダーバード', startup: 9, active: 33, onBlock: -59, damage: 2900 },
  { notation: 'j.236236K', name: 'SA2 スカイサンダーバード', startup: 9, active: 33, damage: 2600 },
  { notation: '[風]j.236236K', name: '[風纏い]SA2 スカイサンダーバード', startup: 9, active: 33, damage: 2900 },
  { notation: '214214P', name: 'SA3 レイジングタイフーン', startup: 7, active: 2, recovery: 106, damage: 4500 },
  { notation: '214214P(CA)', name: 'CA レイジングタイフーン', startup: 7, active: 2, recovery: 106, damage: 5000 },
]

// リリーの通常投げ(公式の順番)
export const LILY_THROWS: SeedMove[] = [
  { notation: 'LPLK', name: 'キャニオンスロー', startup: 5, active: 3, recovery: 23, damage: 1200 },
  { notation: '4LPLK', name: 'クリフフォール', startup: 5, active: 3, recovery: 23, damage: 1200 },
]

// 共通システム(公式の順番)
// - ステップ・ラッシュは全体フレームのみのため数値なし
// - ジャストパリィは入力する技ではないため省略
export const LILY_SYSTEM: SeedMove[] = [
  { notation: '66', name: '前方ステップ' },
  { notation: '44', name: '後方ステップ' },
  { notation: 'HPHK', name: 'ドライブインパクト(アースレイジ)', startup: 26, active: 2, recovery: 35, onBlock: -3, damage: 800 },
  { notation: '6HPHK(ガード中)', name: '[ガード時]ドライブリバーサル(クロスハンマー)', startup: 20, active: 3, recovery: 26, onBlock: -6, damage: 500 },
  { notation: '6HPHK(起き上がり)', name: '[起き上がり時]ドライブリバーサル(クロスハンマー)', startup: 18, active: 3, recovery: 26, onBlock: -6, damage: 500 },
  { notation: 'MPMK', name: 'ドライブパリィ', startup: 1, active: 12, recovery: 33 },
  { notation: 'PDR', name: 'パリィドライブラッシュ' },
  { notation: 'DRC', name: 'キャンセルドライブラッシュ' },
]

// 取り込み用: 公式ページの並び順
export const LILY_SEED: SeedMove[] = [
  ...LILY_NORMALS,
  ...LILY_UNIQUE,
  ...LILY_SPECIALS,
  ...LILY_SUPERS,
  ...LILY_THROWS,
  ...LILY_SYSTEM,
]
