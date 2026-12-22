import { moveNotation, type Move, type Recipe, type Step } from './db'
import { groupBy } from './util'

// 手順の木: 各手順と、その次に続く手順(2つ以上なら分岐)
export type StepNode = { step: Step; children: StepNode[] }

// 表示用のまとまり: 分岐のない一本道の部分と、その後の分岐
export type Segment = { steps: Step[]; branches: Segment[] }

// parentId をたどって木を作る(親が見つからない手順は先頭扱い)
export const buildTree = (steps: Step[]): StepNode[] => {
    const ids = new Set(steps.map(s => s.id))
    const byParent = groupBy(steps, s => (s.parentId && ids.has(s.parentId) ? s.parentId : ''))
    const visited = new Set<string>() // 壊れたデータでの無限ループ防止

    const make = (parentKey: string): StepNode[] => {
        const kids = [...(byParent.get(parentKey) ?? [])].sort((a, b) => a.order - b.order)
        const nodes: StepNode[] = []
        for (const s of kids) {
            if (visited.has(s.id)) continue
            visited.add(s.id)
            nodes.push({ step: s, children: make(s.id) })
        }
        return nodes
    }
    return make('')
}

// 分岐のない部分をつなげて、表示用のまとまりにする
export const toSegments = (nodes: StepNode[]): Segment[] =>
    nodes.map(n => {
        const chain = [n.step]
        let cur = n
        while (cur.children.length === 1) {
            cur = cur.children[0]
            chain.push(cur.step)
        }
        return { steps: chain, branches: toSegments(cur.children) }
    })

// 1行の文字にする(例: 5LK › 5LP › (623HP / 236HP › j.PP))。区切りは手順の表示と同じ ›
export const routeText = (segments: Segment[], label: (s: Step) => string): string =>
    segments
        .map(seg => {
            const head = seg.steps.map(label).join(' › ')
            return seg.branches.length > 0 ? `${head} › (${routeText(seg.branches, label)})` : head
        })
        .join(' / ')

// 手順で使える技の id(本命の技 + OR の技)
export const moveIdsOf = (s: Pick<Step, 'moveId' | 'altMoveIds'>): string[] =>
    [s.moveId, ...(s.altMoveIds ?? [])].filter((id): id is string => !!id)

// 技もレシピの参照もない(メモだけの)手順か
export const isNoteOnly = (s: Pick<Step, 'moveId' | 'altMoveIds' | 'refRecipeId'>) =>
    !s.refRecipeId && moveIdsOf(s).length === 0

export const DELETED_RECIPE_LABEL = '削除されたレシピ'

// 始動技の表記(例: 2LP、複数あれば 2LP OR 5LP)。始動技がなければ ''
export const starterNotation = (starterIds: string[], moves: Map<string, Move>) =>
    starterIds.flatMap(id => {
        const m = moves.get(id)
        return m ? [moveNotation(m)] : []
    }).join(' OR ')

// 参照する手順に出す、参照先の名前: 始動技。始動技が決まらない(先頭がメモだけなど)ときはタイトル
export const refName = (starterIds: string[], moves: Map<string, Move>, title: string) =>
    starterNotation(starterIds, moves) || title

// 自分自身を参照する手順(ループコンボ)の表記: ↻ と、戻り先の始動技(例: ↻2LP)。
// 始動技が決まらないときは、↻最初に戻る
export const loopNotation = (starterIds: string[], moves: Map<string, Move>) =>
    `↻${starterNotation(starterIds, moves) || '最初に戻る'}`

// 手順の表記(例: 2LP、OR の技があれば 2LP OR 5LP。通称があれば通称)。
// recipeNames は参照先の名前(refName)。
// レシピの参照は「参照先の名前」(自分自身ならループの表記)、メモだけの手順は、メモの文字
// starterIds は、この手順があるレシピの始動技(ループの表記に使う)
export const stepNotation = (
    s: Step, moves: Map<string, Move>, recipeNames: Map<string, string>, starterIds: string[],
) => {
    if (s.refRecipeId === s.recipeId) return loopNotation(starterIds, moves)
    if (s.refRecipeId) return `「${recipeNames.get(s.refRecipeId) ?? DELETED_RECIPE_LABEL}」`
    const ids = moveIdsOf(s)
    if (ids.length === 0) return s.inputNote.trim() || '?'
    return ids.map(id => {
        const m = moves.get(id)
        return m ? moveNotation(m) : '?'
    }).join(' OR ')
}

// ---- レシピの参照 ----
// ループコンボを表せるように、参照は循環してもよい。参照をたどる処理は、一度通ったレシピで打ち切ること

// 始動技として使える技: 先頭の手順の技と、その OR の技。先頭がレシピの参照なら、参照先の始動技
// (参照先が削除されてメモに置き換わった手順なら、残してある始動技)。
// 先頭から別の枝に分かれているときは、どの枝の先頭の技も含める(1つ目の枝の技が先頭に来る)
export const starterIdsOf = (
    steps: Step[], stepsByRecipe: Map<string, Step[]>, visited = new Set<string>(),
): string[] => {
    const ids = buildTree(steps).flatMap(({ step }) => {
        const ref = step.refRecipeId
        if (!ref) return isNoteOnly(step) ? step.keptStarterIds ?? [] : moveIdsOf(step)
        if (visited.has(ref)) return []
        return starterIdsOf(stepsByRecipe.get(ref) ?? [], stepsByRecipe, new Set(visited).add(ref))
    })
    return [...new Set(ids)]
}

// レシピの始動技。手順から決まらない(先頭がメモだけなど)ときは、保存してある始動技
export const recipeStarterIds = (
    r: Pick<Recipe, 'id' | 'starterMoveId'>, stepsByRecipe: Map<string, Step[]>,
): string[] => {
    const fromTree = starterIdsOf(stepsByRecipe.get(r.id) ?? [], stepsByRecipe, new Set([r.id]))
    return fromTree.length > 0 ? fromTree : r.starterMoveId ? [r.starterMoveId] : []
}

// 始動技順に並べる: 1つ目の始動技の、技マスタでの位置で比べる。技が見つからないものは最後。
// sort は安定なので、同じ始動技の中は元の順のまま
export const sortByStarter = <T>(list: T[], starterIds: (x: T) => string[], moves: Move[]) => {
    const moveOrder = new Map(moves.map((m, i) => [m.id, i]))
    const rank = (x: T) => moveOrder.get(starterIds(x)[0]) ?? Number.MAX_SAFE_INTEGER
    return [...list].sort((a, b) => rank(a) - rank(b))
}

// 分岐のない古い形式(order が 1, 2, 3…)の手順を、一本道の木に変換する
export const linearToTree = (steps: Step[]): Step[] => {
    const result: Step[] = []
    for (const list of groupBy(steps, s => s.recipeId).values()) {
        const sorted = [...list].sort((a, b) => a.order - b.order)
        sorted.forEach((s, i) => {
            result.push({ ...s, parentId: i === 0 ? undefined : sorted[i - 1].id, order: 1 })
        })
    }
    return result
}

// すべての手順(分岐した枝も含む)
export const allSteps = (segments: Segment[]): Step[] =>
    segments.flatMap(seg => [...seg.steps, ...allSteps(seg.branches)])

// どこかで分岐しているか
export const hasBranch = (segments: Segment[]) =>
    segments.length > 1 || segments.some(seg => seg.branches.length > 0)
