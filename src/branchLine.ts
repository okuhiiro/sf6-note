import type { CSSProperties } from 'react'

// 分岐の線(縦線と、各枝への横線)。文字ではなく枠線で描いて、行の間でも途切れないようにする。
// 一覧(RouteView)と編集フォーム(RecipeForm)で同じ見た目にそろえる

export const BRANCH_INDENT = 20   // 分岐した枝の左の余白(線を引く場所)
export const LINE_X = 6           // 縦線の左端の位置
export const LINE_COLOR = '#8889'
const LINE = `1px solid ${LINE_COLOR}`

// 縦線: 枝の入れ物(position: relative)の上端から、下端(bottom だけ延ばせる)まで通す
export const branchVerticalStyle = (bottom = 0): CSSProperties => ({
    position: 'absolute', left: LINE_X, top: 0, bottom, borderLeft: LINE,
})

// 横線: 枝の1行目の左に置く(その行は position: relative にして、入れ物の上端から始まること)。
// 最後の枝は、上からの縦線とつないだ └ の形、それ以外は ├ の横線だけ
export const branchElbowStyle = (last: boolean): CSSProperties => ({
    position: 'absolute', right: '100%', width: BRANCH_INDENT - LINE_X,
    ...(last
        ? { top: 0, height: '50%', boxSizing: 'border-box', borderLeft: LINE, borderBottom: LINE }
        : { top: 'calc(50% - 1px)', borderTop: LINE }),
})
