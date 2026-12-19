import { moveNotation, type Move, type Step } from './db'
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

// 技のない(メモだけの)手順か
export const isNoteOnly = (s: Pick<Step, 'moveId' | 'altMoveIds'>) => moveIdsOf(s).length === 0

// 手順の表記(例: 2LP、OR の技があれば 2LP OR 5LP。通称があれば通称)。
// メモだけの手順は、メモの文字(要約や自動タイトルに使う)
export const stepNotation = (s: Step, moves: Map<string, Move>) => {
    const ids = moveIdsOf(s)
    if (ids.length === 0) return s.inputNote.trim() || '?'
    return ids.map(id => {
        const m = moves.get(id)
        return m ? moveNotation(m) : '?'
    }).join(' OR ')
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

// 最初の枝だけをたどった一本道(一覧の要約表示用)
export const mainPath = (segments: Segment[]): Step[] => {
    const path: Step[] = []
    let segs = segments
    while (segs.length > 0) {
        path.push(...segs[0].steps)
        segs = segs[0].branches
    }
    return path
}

// 手順の総数(分岐した枝も含む)
export const countSteps = (segments: Segment[]): number =>
    segments.reduce((n, seg) => n + seg.steps.length + countSteps(seg.branches), 0)

// どこかで分岐しているか
export const hasBranch = (segments: Segment[]) =>
    segments.length > 1 || segments.some(seg => seg.branches.length > 0)
