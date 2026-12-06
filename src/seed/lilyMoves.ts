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

// 技ごとの説明(公式フレームデータの「備考」を要約。数値にできなかった硬直なども記載)
const WIND = '風纏い中は次のコンドルスパイア・トマホークバスター・コンドルダイブ・サンダーバード・スカイサンダーバードの性質が変化'
const AIR_INV = (to: number) => `1-${to}F 空中判定の打撃・空弾属性に対して無敵`

export const LILY_NOTES: Record<string, string[]> = {
  // 通常技
  '5LP': ['連打キャンセル対応'],
  '5LK': ['連打キャンセル対応'],
  '5HP': ['地上パニッシュカウンター時膝崩れ', '空中パニッシュカウンター時吹き飛びダウン'],
  '5HK': ['カウンター/パニッシュカウンター時吹き飛びダウン'],
  '2LP': ['連打キャンセル対応'],
  '2LK': ['連打キャンセル対応'],
  '2HP': ['空中カウンター/空中パニッシュカウンター時吹き飛びダウン'],
  '2HK': ['ヒット時ダウン', 'パニッシュカウンター時ダウン時間増加、ハードノックダウン', '初段がガードされた時のみ2段目が上段判定'],
  'j.LK': ['めくり性能'],
  'j.MP': ['空中ヒット時吹き飛びダウン'],
  'j.MK': ['めくり性能'],
  'j.HP': ['空中ヒット時叩きつけダウン'],
  // 特殊技
  '3HP': ['5-19F 足元無敵', '強制しゃがみ効果', '空中ヒット時叩きつけダウン'],
  'j.2HP': ['めくり性能'],
  'j.MP>MP': ['空中ヒット時吹き飛びダウン', 'SA2 スカイサンダーバードでのみキャンセル可能'],
  '6HP': ['空中ヒット時吹き飛びダウン'],
  '6HP>HP': ['空中ヒット時吹き飛びダウン'],
  '6HP>HP>HP': ['ヒット時ダウン'],
  // 必殺技
  '214LP': ['15F目までにボタンを離すと攻撃に移行', 'ホールドで風纏いをストック(46F目:1つ目、71F目:2つ目、90F目:3つ目)', WIND],
  '214MP': ['45F目までにボタンを離すと攻撃持続1F目で風纏いをストック', 'ホールドで46F目・71F目・90F目にストック', '空中ヒット時吹き飛びダウン', WIND],
  '214HP': ['45F目までにボタンを離すと攻撃持続1F目で風纏いをストック', 'ホールドで46F目・71F目・90F目にストック', '空中ヒット時吹き飛びダウン', WIND],
  '214PP': ['25F目までにボタンを離すと攻撃持続1F目で風纏いをストック', 'ホールド時は38F目でストック(全体40F)', WIND],
  '236LK': ['8-30F 空中判定'],
  '236MK': ['9-35F 空中判定'],
  '236HK': ['11-39F 空中判定'],
  '236LK+MK': ['7-29F 空中判定', 'SA2 スカイサンダーバードでのみキャンセル可能'],
  '236MK+HK': ['7-29F 空中判定', 'SA2 スカイサンダーバードでのみキャンセル可能'],
  '[風]236LK': ['9-39F 空中判定'],
  '[風]236MK': ['13-43F 空中判定'],
  '[風]236HK': ['17-47F 空中判定'],
  '[風]236LK+MK': ['9-34F 空中判定', '9-32F 飛び道具に対して無敵', 'SA2 スカイサンダーバードでのみキャンセル可能'],
  '[風]236MK+HK': ['9-34F 空中判定', '9-32F 飛び道具に対して無敵', 'SA2 スカイサンダーバードでのみキャンセル可能'],
  '623LP': [AIR_INV(10), '7-37F 空中判定', '硬直 20+着地後12'],
  '623MP': [AIR_INV(12), '9-44F 空中判定', '硬直 24+着地後12'],
  '623HP': [AIR_INV(14), '11-49F 空中判定', '硬直 25+着地後12'],
  '623PP': [AIR_INV(10), '1-10F 投げに対して無敵', '7-45F 空中判定', 'OD コンドルダイブへのみ派生可能', '硬直 27+着地後15'],
  '[風]623LP': [AIR_INV(10), '7-37F 空中判定', '硬直 20+着地後12'],
  '[風]623MP': [AIR_INV(12), '9-44F 空中判定', '持続 6-9F、10-19F', '硬直 24+着地後12'],
  '[風]623HP': [AIR_INV(14), '11-49F 空中判定', '硬直 25+着地後12'],
  '[風]623PP': [AIR_INV(10), '1-10F 投げに対して無敵', '7-45F 空中判定', 'OD コンドルダイブへのみ派生可能', '硬直 27+着地後15'],
  'j.PP': ['垂直か前ジャンプ中に', 'めくり性能', '持続 12F-着地まで、硬直 着地後24'],
  'j.PPP': ['垂直か前ジャンプ中、またはODトマホークバスター中に', 'めくり性能', 'ODトマホークバスターからの派生版はコンボ補正35%', '持続 12F-着地まで、硬直 着地後24'],
  '[風]j.PP': ['めくり性能', '初段ヒット時、次のフレームで2段目が発生', 'ヒット/ガード時、風纏いストックを消費して1回のみコンドルダイブに派生可能', '持続 12F-着地まで、硬直 着地後24'],
  '[風]j.PPP': ['めくり性能', '初段ヒット時、次のフレームで2段目が発生', 'ヒット/ガード時、風纏いストックを消費して1回のみコンドルダイブに派生可能(OD版のDゲージ消費量は10000)', 'ODトマホークバスターからの派生版はコンボ補正35%'],
  '360LP': ['近距離で', 'パニッシュカウンター時ダメージ 2300'],
  '360MP': ['近距離で', 'パニッシュカウンター時ダメージ 2760'],
  '360HP': ['近距離で', 'パニッシュカウンター時ダメージ 3220(モダン簡易入力時 2576)'],
  '360PP': ['近距離で', 'パニッシュカウンター時ダメージ 3350(モダン簡易入力時 2680)'],
  // スーパーアーツ
  '236236P': ['1-11F 打撃・投げに対して無敵', '2段目ヒット時に派生', '最低保障ダメージ30%'],
  '236236K': ['1-12F 完全無敵', '13-41F 飛び道具無敵', '13-80F 空中判定', '最低保障ダメージ40%', '硬直 39+着地後24'],
  '[風]236236K': ['1-12F 完全無敵', '13-41F 飛び道具無敵', '13-80F 空中判定', '最低保障ダメージ40%', '硬直 39+着地後24'],
  'j.236236K': ['1-12F 完全無敵', '13-41F 飛び道具無敵', '最低保障ダメージ40%', '硬直 着地後25'],
  '[風]j.236236K': ['1-12F 完全無敵', '13-41F 飛び道具無敵', '最低保障ダメージ40%', '硬直 着地後25'],
  '214214P': ['近距離で', '1-8F 完全無敵', '最低保障ダメージ50%'],
  '214214P(CA)': ['近距離で、体力25%以下で', '1-8F 完全無敵', '最低保障ダメージ50%'],
  // 通常投げ
  'LPLK': ['近距離で(ニュートラルか前入れ)', 'パニッシュカウンター時: ダメージ2040、SAゲージ4000増加、ハードノックダウン'],
  '4LPLK': ['近距離で', 'パニッシュカウンター時: ダメージ2040、SAゲージ4000増加、ハードノックダウン'],
  // 共通システム
  '66': ['全体21F'],
  '44': ['全体24F', '1-15F 投げ無敵'],
  'HPHK': ['1-27F アーマー判定(2回)', 'パニッシュカウンターかアーマー成立後のヒットで、地上は膝崩れ・空中は吹き飛びダウン、SAゲージ3000増加'],
  '6HPHK(ガード中)': ['ガード中かドライブパリィ成立中に', 'リカバリアブルダメージ', '1-22F 完全無敵', 'ヒット時硬直5F増加'],
  '6HPHK(起き上がり)': ['起き上がり時に', 'リカバリアブルダメージ', '1-20F 完全無敵', 'ヒット時硬直5F増加'],
  'MPMK': ['4F目からドライブラッシュでキャンセル可', 'ボタンホールドでパリィの持続を延長可', '硬直部分はガードのみ可', '動作中は常に被パニッシュカウンター判定'],
  'PDR': ['ドライブパリィ中に66', '全体45F、暗転10F', '9F目から攻撃行動、24F目からパリィ以外の行動でキャンセル可'],
  'DRC': ['必殺技キャンセル可能な攻撃のヒット中に', '暗転9F', '10F目から攻撃行動、25F目からパリィ以外の行動でキャンセル可'],
}

// 公式フレームデータの「キャンセル」欄(空欄の技は載せていない)
//   C / SA / SA2 / SA3 は公式の表記のまま。※ は条件付き(詳細は備考)
export const LILY_CANCEL: Record<string, string> = {
  '5LP': 'C', '5LK': 'C', '5MK': 'C', '5HP': 'C',
  '2LP': 'C', '2MP': 'SA', '2MK': 'C', '2HP': 'C',
  'j.MP': 'C',
  '4HP': 'C', 'j.MP>MP': '※', '6HP': 'C',
  '214LP': 'SA3', '214MP': 'SA3', '214HP': 'SA3', '214PP': 'SA2',
  '236LK+MK': '※', '236MK+HK': '※', '[風]236LK+MK': '※', '[風]236MK+HK': '※',
  '623PP': '※', '[風]623PP': '※',
  'MPMK': '※', 'PDR': '※', 'DRC': '※',
}

// 取り込み用: 公式ページの並び順。分類(category)・キャンセル欄(cancel)・公式の備考(officialNotes)を付ける
export const LILY_SEED: SeedMove[] = [
  ...LILY_NORMALS.map(m => ({ ...m, category: 'normal' as const })),
  ...LILY_UNIQUE.map(m => ({ ...m, category: 'unique' as const })),
  ...LILY_SPECIALS.map(m => ({ ...m, category: 'special' as const })),
  ...LILY_SUPERS.map(m => ({ ...m, category: 'super' as const })),
  ...LILY_THROWS.map(m => ({ ...m, category: 'throw' as const })),
  ...LILY_SYSTEM.map(m => ({ ...m, category: 'system' as const })),
].map(m => ({
  ...m,
  cancel: LILY_CANCEL[m.notation],
  officialNotes: LILY_NOTES[m.notation]?.join('\n'),
}))
