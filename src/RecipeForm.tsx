import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
    db, newId, getMoves, moveNotation,
    type Kind, type Contact, type Move, type Position, type Recipe, type Step,
} from './db'
import type { CharacterId } from './characters'
import { KIND_LABEL, CONTACT_LABEL, POSITION_LABEL } from './labels'
import {
    DELETED_RECIPE_LABEL, buildTree, loopNotation, moveIdsOf, recipeStarterIds, refName, routeText, sortByStarter,
    starterIdsOf, stepNotation, toSegments,
} from './stepTree'
import { groupBy } from './util'
import MovePicker from './MovePicker'
import { BRANCH_INDENT, branchElbowStyle, branchVerticalStyle } from './branchLine'

// 1列のグリッド。minmax(0, 1fr) で、中身(長い技名のプルダウンなど)より狭く縮めるようにする。
// ただの display: grid だと、列が中身の幅より縮まず、スマホで横にはみ出す
const oneColumn = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }

// タグのボタン。付いているタグは色付き・太字
const chipStyle = (selected: boolean) => ({
    fontSize: 12,
    padding: '2px 8px',
    borderRadius: 12,
    border: '1px solid #8886',
    background: selected ? '#3a8ef055' : 'transparent',
    fontWeight: selected ? 700 : 400,
    color: 'inherit',
    opacity: selected ? 1 : 0.7,
})

// 保存前の手順(画面の中だけで使う)。parentKey は直前の手順の key('' なら先頭)
// altMoveIds は OR で使える技(例: 2LP OR 5LP)。続きは共通
// refRecipeId は参照するレシピ('' ならなし)。参照する手順は技を持たない
// keptStarterIds は、参照先が削除されてメモに置き換わった手順の始動技(技かレシピを選ぶか、メモを空にするとなくなる)
type DraftStep = {
    key: string; parentKey: string; moveId: string; altMoveIds: string[]; refRecipeId: string
    keptStarterIds: string[]; inputNote: string
}

// 当たり方の選択肢(表示する順番)
const ALL_CONTACTS = Object.keys(CONTACT_LABEL) as Contact[]

// OR の技のボタン
const altChipStyle = {
    fontSize: 12,
    padding: '2px 8px',
    borderRadius: 12,
    border: '1px solid #8886',
    background: 'transparent',
    color: 'inherit',
}

type Props = {
    characterId: CharacterId
    sortByStarterMove: boolean // 一覧の並び順が始動技順か(参照先の候補も同じ順に並べる)
    editing?: { recipe: Recipe; steps: Step[]; tagIds: string[] } // 渡されたら編集モード
    onDone?: () => void                          // 編集モードで、更新・キャンセルのときに呼ぶ
}

export default function RecipeForm({ characterId, sortByStarterMove, editing, onDone }: Props) {
    const moves = useLiveQuery(() => getMoves(characterId), [characterId])

    // 技選びのパネルを開いている手順の key と、OR の技を選んでいるか(null なら閉じている)
    const [picking, setPicking] = useState<{ key: string; alt: boolean } | null>(null)
    const isPicking = (key: string, alt: boolean) => picking?.key === key && picking.alt === alt
    const r = editing?.recipe
    // このレシピの id。新規でも、自分自身への参照(ループ)を選べるように先に決めておく
    const [newRecipeId, setNewRecipeId] = useState(newId)
    const selfId = r?.id ?? newRecipeId

    // 編集モードなら、既存の値を初期値にする
    const [kind, setKind] = useState<Kind>(r?.kind ?? 'combo')
    const [title, setTitle] = useState(r?.title ?? '')
    // 当たり方は最低1つ。保存済みのデータが空でも(不正なデータ)通常ヒットから始める
    const [contacts, setContacts] = useState<Contact[]>(r?.contacts?.length ? r.contacts : ['normal'])
    // 当たり方の付け外し(最低1つは必要なので、最後の1つは外さない)
    const toggleContact = (c: Contact) =>
        setContacts(contacts.includes(c)
            ? (contacts.length > 1 ? contacts.filter(x => x !== c) : contacts)
            : [...contacts, c])
    const [position, setPosition] = useState<Position>(r?.position ?? 'center')
    const [damage, setDamage] = useState(r?.damage?.toString() ?? '')
    const [notes, setNotes] = useState(r?.notes ?? '')

    // タグ: 登録済みのタグ全部と、このレシピに付けるタグ
    const allTags = useLiveQuery(() => db.tags.orderBy('name').toArray())
    const [tagIds, setTagIds] = useState<string[]>(editing?.tagIds ?? [])
    const [newTag, setNewTag] = useState('')
    const [manageTags, setManageTags] = useState(false) // タグの整理(削除)モード

    // タグごとに、付いているレシピの数(整理モードで表示)
    const tagUsage = useLiveQuery(async () => {
        const counts = new Map<string, number>()
        for (const rt of await db.recipeTags.toArray()) counts.set(rt.tagId, (counts.get(rt.tagId) ?? 0) + 1)
        return counts
    })
    const [steps, setSteps] = useState<DraftStep[]>(() => {
        if (!editing) return []
        const ids = new Set(editing.steps.map(s => s.id))
        return editing.steps.map(s => ({
            key: s.id,
            parentKey: s.parentId && ids.has(s.parentId) ? s.parentId : '',
            moveId: s.moveId ?? '',
            altMoveIds: s.altMoveIds ?? [],
            refRecipeId: s.refRecipeId ?? '',
            keptStarterIds: s.keptStarterIds ?? [],
            inputNote: s.inputNote,
        }))
    })

    // 参照先の候補にするレシピ(同じキャラ)と、全レシピの手順
    const recipeData = useLiveQuery(async () => {
        const [recipes, allSteps] = await Promise.all([
            db.recipes.where('characterId').equals(characterId).toArray(),
            db.steps.toArray(),
        ])
        return {
            recipes: recipes.sort((a, b) => b.createdAt - a.createdAt),
            stepsByRecipe: groupBy(allSteps, s => s.recipeId),
        }
    }, [characterId])

    if (moves && moves.length === 0) {
        return <p>先に「技マスタ」で技を登録してください。</p>
    }

    // ある手順の次に続く手順(2つ以上なら分岐)
    const childrenOf = (parentKey: string) => steps.filter(s => s.parentKey === parentKey)

    // 技選びのパネルを開いていた手順が、技もメモもないままなら消す(続きの手順があれば残す。
    // メモだけの手順は残す)。keep の手順は消さない(同じ手順のパネルを開き直すときや、その手順に続きを足すとき)
    const dropEmptyPicked = (list: DraftStep[], keep?: string) => {
        if (!picking || picking.key === keep) return list
        const cur = list.find(s => s.key === picking.key)
        if (!cur || cur.moveId || cur.refRecipeId || cur.inputNote.trim()) return list
        if (list.some(s => s.parentKey === cur.key)) return list
        return list.filter(s => s !== cur)
    }

    // 技選びのパネルを開く・閉じる・別の手順に切り替える。
    // それまで開いていた手順が技を選ばないままなら、その手順は消す
    const changePicking = (next: { key: string; alt: boolean } | null) => {
        const rest = dropEmptyPicked(steps, next?.key)
        if (rest !== steps) setSteps(rest)
        setPicking(next)
    }
    const togglePicking = (key: string, alt: boolean) => changePicking(isPicking(key, alt) ? null : { key, alt })

    // parentKey の手順の次に、手順を1つ足す(すでに続きがあれば分岐になる)
    // 足した手順は技が未選択のまま、すぐに技選びのパネルを開く
    const addNext = (parentKey: string, base = dropEmptyPicked(steps, parentKey)) => {
        const key = newId()
        setSteps([...base, {
            key, parentKey, moveId: '', altMoveIds: [], refRecipeId: '', keptStarterIds: [], inputNote: '',
        }])
        setPicking({ key, alt: false })
    }

    const moveById = new Map(moves?.map(m => [m.id, m]))

    const stepsByRecipe = recipeData?.stepsByRecipe ?? new Map<string, Step[]>()
    // 参照する手順に出す、参照先の名前(始動技)
    // (save では、描画で使う値を渡さないように、技の Map を作り直して呼ぶ。渡すと lint の react-hooks/purity に掛かる)
    const namesWith = (moveMap: Map<string, Move>) => new Map(recipeData?.recipes.map(
        x => [x.id, refName(recipeStarterIds(x, stepsByRecipe), moveMap, x.title)]))
    const recipeNames = namesWith(moveById)

    // 入力中の手順を、保存する形にする。order は同じ直前の手順を持つ中での順番
    const toSteps = (): Step[] => {
        const siblingCount = new Map<string, number>()
        return steps.map(s => {
            const order = (siblingCount.get(s.parentKey) ?? 0) + 1
            siblingCount.set(s.parentKey, order)
            return {
                id: s.key,
                recipeId: selfId,
                parentId: s.parentKey || undefined,
                order,
                moveId: s.moveId || undefined,
                altMoveIds: s.altMoveIds.length > 0 ? s.altMoveIds : undefined,
                refRecipeId: s.refRecipeId || undefined,
                keptStarterIds: s.keptStarterIds.length > 0 ? s.keptStarterIds : undefined,
                inputNote: s.inputNote,
            }
        })
    }
    // このレシピの始動技(先頭の手順の技。参照なら参照先の始動技)と、ループの手順の表記
    const starterIdsFor = (list: Step[]) => starterIdsOf(list, stepsByRecipe, new Set([selfId]))
    const loopText = loopNotation(starterIdsFor(toSteps()), moveById)

    // 参照先の候補は、同じキャラの他のレシピ(自分自身は、下の loopOption で選ぶ)。
    // 並びは一覧と同じ(新しい順か、始動技順)
    const recipes = recipeData?.recipes.filter(x => x.id !== selfId) ?? []
    const recipeOptions = (sortByStarterMove
        ? sortByStarter(recipes, x => recipeStarterIds(x, stepsByRecipe), moves ?? [])
        : recipes)
        .map(x => ({
            id: x.id,
            title: x.title,
            detail: [
                KIND_LABEL[x.kind],
                x.contacts.map(c => CONTACT_LABEL[c]).join('・'),
                POSITION_LABEL[x.position],
                ...(x.damage !== undefined ? [`${x.damage}ダメ`] : []),
            ].join(' / '),
            disabled: false,
        }))

    // 自分自身への参照(ループコンボ用)。先頭の手順は、戻る前の手順がないので選べない
    const loopOption = (s: DraftStep) => ({
        id: selfId,
        title: loopText,
        detail: s.parentKey ? '始動技に戻って繰り返す(ループコンボ)' : '先頭の手順のため選べません',
        disabled: !s.parentKey,
    })

    // 技もメモもレシピの参照もない手順があるか(あれば保存できない。メモだけの手順は OK)
    const emptyStep = steps.some(s => !s.moveId && !s.refRecipeId && !s.inputNote.trim())
    // 参照先が削除された手順があるか(入力中に、別のタブなどで削除した場合。あれば保存できない)
    const missingRef = !!recipeData &&
        steps.some(s => s.refRecipeId && s.refRecipeId !== selfId && !recipeNames.has(s.refRecipeId))

    const toggleTag = (id: string) =>
        setTagIds(tagIds.includes(id) ? tagIds.filter(x => x !== id) : [...tagIds, id])

    // 入力したタグを付ける。同じ名前のタグがなければ作る
    const addTag = async () => {
        const name = newTag.trim()
        if (!name) return
        const existing = await db.tags.where('name').equals(name).first()
        const id = existing?.id ?? newId()
        if (!existing) await db.tags.add({ id, name })
        if (!tagIds.includes(id)) setTagIds([...tagIds, id])
        setNewTag('')
    }

    // タグそのものを削除する(付いているレシピからも外れる。レシピ自体は消えない)
    const deleteTags = async (ids: string[]) => {
        await db.transaction('rw', db.tags, db.recipeTags, async () => {
            await db.recipeTags.where('tagId').anyOf(ids).delete()
            await db.tags.bulkDelete(ids)
        })
        setTagIds(tagIds.filter(id => !ids.includes(id)))
    }

    const deleteTag = async (id: string, name: string) => {
        const count = tagUsage?.get(id) ?? 0
        const ok = window.confirm(
            count > 0
                ? `タグ「${name}」を削除します。付いている${count}件のレシピからも外れます(レシピは消えません)。よろしいですか?`
                : `タグ「${name}」を削除します。よろしいですか?`,
        )
        if (ok) await deleteTags([id])
    }

    // どのレシピにも付いていないタグ
    const unusedTagIds = (allTags ?? []).filter(t => !tagUsage?.get(t.id)).map(t => t.id)
    const deleteUnusedTags = async () => {
        if (!window.confirm(`どのレシピにも付いていないタグ${unusedTagIds.length}件を削除します。よろしいですか?`)) return
        await deleteTags(unusedTagIds)
    }

    const updateStep = (key: string, patch: Partial<DraftStep>) =>
        setSteps(steps.map(s => (s.key === key ? { ...s, ...patch } : s)))

    // 分岐の枝の順番を入れ替える(dir: -1 で上、1 で下)。続きの手順は枝についていく。
    // 並びは steps の並び順で決まる(保存時に order を振り直す)ので、隣の枝の先頭と位置を交換する
    const moveBranch = (key: string, dir: -1 | 1) => {
        const cur = steps.find(s => s.key === key)
        if (!cur) return
        const sibs = childrenOf(cur.parentKey)
        const other = sibs[sibs.indexOf(cur) + dir]
        if (!other) return
        const next = [...steps]
        const i = next.indexOf(cur)
        const j = next.indexOf(other)
        next[i] = other
        next[j] = cur
        setSteps(next)
    }

    // 一本道の手順を入れ替える(dir: -1 で前の手順と、1 で次の手順と)。
    // 木の形は変えず、技・OR の技・メモを交換する。次の手順は、続きが1つだけのときだけ(分岐の手前では入れ替えない)。
    // 開いている技選びは、空の手順を消してから閉じる(中身が入れ替わるので)
    const moveStep = (key: string, dir: -1 | 1) => {
        const base = dropEmptyPicked(steps)
        const cur = base.find(s => s.key === key)
        if (!cur) return
        const next = dir === -1
            ? base.find(s => s.key === cur.parentKey)
            : (kids => (kids.length === 1 ? kids[0] : undefined))(base.filter(s => s.parentKey === cur.key))
        if (!next) return
        const content = (s: DraftStep) => ({
            moveId: s.moveId, altMoveIds: s.altMoveIds, refRecipeId: s.refRecipeId,
            keptStarterIds: s.keptStarterIds, inputNote: s.inputNote,
        })
        setSteps(base.map(s => (s === cur ? { ...s, ...content(next) } : s === next ? { ...s, ...content(cur) } : s)))
        setPicking(null)
    }

    // 手順と、その後に続く手順をまとめて消す
    const removeStep = (key: string) => {
        const removed = new Set([key])
        let changed = true
        while (changed) {
            changed = false
            for (const s of steps) {
                if (!removed.has(s.key) && removed.has(s.parentKey)) {
                    removed.add(s.key)
                    changed = true
                }
            }
        }
        setSteps(steps.filter(s => !removed.has(s.key)))
        if (picking && removed.has(picking.key)) setPicking(null)
    }

    const save = async () => {
        if (steps.length === 0 || emptyStep || missingRef) return
        const moveMap = new Map(moves?.map(m => [m.id, m]))
        const now = Date.now()
        const recipeId = selfId

        const newSteps = toSteps()
        const starterIds = starterIdsFor(newSteps)
        const autoTitle = routeText(toSegments(buildTree(newSteps)),
            s => stepNotation(s, moveMap, namesWith(moveMap), starterIds))

        // 新規でも編集でも共通の項目
        const fields = {
            kind,
            title: title.trim() || autoTitle,
            notes,
            starterMoveId: starterIds[0], // 先頭の手順(参照なら参照先の始動技)
            contacts: ALL_CONTACTS.filter(c => contacts.includes(c)), // 並びは選択肢の順にそろえる
            position,
            damage: damage.trim() === '' ? undefined : Number(damage),
            updatedAt: now,
        }

        await db.transaction('rw', db.recipes, db.steps, db.recipeTags, async () => {
            if (r) {
                // 編集: レシピを上書きし、古い手順を消す
                await db.recipes.update(recipeId, fields)
                await db.steps.where('recipeId').equals(recipeId).delete()
            } else {
                // 新規: レシピを追加
                await db.recipes.add({
                    ...fields,
                    id: recipeId,
                    characterId,
                    isFavorite: false,
                    inUse: false,
                    mastery: 0,
                    createdAt: now,
                })
            }
            // どちらも、今の手順を入れる
            await db.steps.bulkAdd(newSteps)
            // タグも入れ直す
            await db.recipeTags.where('recipeId').equals(recipeId).delete()
            await db.recipeTags.bulkAdd(tagIds.map(tagId => ({ id: newId(), recipeId, tagId })))
        })

        if (r) {
            onDone?.()
            return
        }
        setTitle('')
        setDamage('')
        setNotes('')
        setTagIds([])
        setSteps([])
        setNewRecipeId(newId())
    }

    // 選んだ技を手順に入れる。本命の技なら差し替え、OR の技なら足す(同じ技は二重に入れない)
    const selectMove = (s: DraftStep, id: string, alt: boolean) => {
        if (!alt) {
            updateStep(s.key, {
                moveId: id, altMoveIds: s.altMoveIds.filter(x => x !== id), refRecipeId: '', keptStarterIds: [],
            })
        } else if (id !== s.moveId && !s.altMoveIds.includes(id)) {
            updateStep(s.key, { altMoveIds: [...s.altMoveIds, id] })
        }
        setPicking(null)
    }

    // 手順を、他のレシピの参照にする(技と OR の技は外す)
    const selectRecipe = (s: DraftStep, id: string) => {
        updateStep(s.key, { refRecipeId: id, moveId: '', altMoveIds: [], keptStarterIds: [] })
        setPicking(null)
    }

    // 手順1行分: 1行目に技、(あれば)OR の技、最後の行にメモと操作ボタン。
    // branch は、分岐した枝の先頭のときだけ指定する(mid: 次の枝がある、last: 最後の枝)。1行目の左に線を付ける
    const row = (s: DraftStep, branch?: 'mid' | 'last') => {
        const mainMove = moveById.get(s.moveId)
        // ▲▼ は全部の行に出す。分岐の先頭(同じ手順の次に複数の枝がある)なら枝ごと、そうでなければ前後の手順と入れ替える
        const sibs = childrenOf(s.parentKey)
        const branchIndex = sibs.indexOf(s)
        const isBranchHead = sibs.length > 1
        // ただし、入れ替えると「自分自身へのループ」が先頭の手順に来るときは、入れ替えない(loopOption と同じ制限)
        const loopToHead = (upper: DraftStep, lower: DraftStep) => !upper.parentKey && lower.refRecipeId === selfId
        const parent = steps.find(x => x.key === s.parentKey)
        const kids = childrenOf(s.key)
        const canUp = isBranchHead ? branchIndex > 0 : !!parent && !loopToHead(parent, s)
        const canDown = isBranchHead ? branchIndex < sibs.length - 1 : kids.length === 1 && !loopToHead(s, kids[0])
        const unit = isBranchHead ? '枝' : '手順'
        const note = isBranchHead ? '(続きの手順もいっしょに動く)' : '(前後の手順と技・メモを入れ替える)'
        const move = isBranchHead ? moveBranch : moveStep
        return (
        <div key={s.key} style={{ ...oneColumn, gap: 4, marginBottom: 8 }}>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center', position: 'relative' }}>
                {branch && <span aria-hidden style={branchElbowStyle(branch === 'last')} />}
                {/* 押すと技選びのパネルを開く */}
                <button onClick={() => togglePicking(s.key, false)}
                    aria-expanded={isPicking(s.key, false)}
                    style={{ flex: 1, minWidth: 0, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.refRecipeId === selfId ? <strong>{loopText}</strong>
                        : s.refRecipeId ? <>レシピ: <strong>{recipeNames.get(s.refRecipeId) ?? (recipeData ? DELETED_RECIPE_LABEL : '…')}</strong></>
                        : mainMove ? <><strong>{moveNotation(mainMove)}</strong> {mainMove.name}</>
                        : <span style={{ opacity: 0.6 }}>{s.inputNote.trim() ? '技なし(メモだけ) ▼' : '技を選ぶ ▼'}</span>}
                </button>
                {/* OR で使える技を足す(続きは共通)。技選びを開いている間は「－OR」になり、押すと閉じる */}
                <button onClick={() => togglePicking(s.key, true)} aria-expanded={isPicking(s.key, true)}
                    disabled={!s.moveId} title="この手順と OR で使える技を足す(続きは共通)">
                    {isPicking(s.key, true) ? '－' : '＋'}OR
                </button>
            </div>
            {s.altMoveIds.length > 0 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, opacity: 0.7 }}>OR:</span>
                    {s.altMoveIds.map(id => {
                        const altMove = moveById.get(id)
                        return (
                        <button key={id} onClick={() => updateStep(s.key, { altMoveIds: s.altMoveIds.filter(x => x !== id) })}
                            title={`${altMove ? altMove.name : ''} を外す`} style={altChipStyle}>
                            {altMove ? moveNotation(altMove) : '?'} ×
                        </button>
                        )
                    })}
                </div>
            )}
            {picking?.key === s.key && moves && (
                <MovePicker
                    key={picking.alt ? 'alt' : 'main'}
                    moves={moves}
                    value={picking.alt ? '' : s.moveId}
                    disabledIds={picking.alt ? moveIdsOf(s) : undefined}
                    onSelect={id => selectMove(s, id, picking.alt)}
                    onClose={() => changePicking(null)}
                    recipes={picking.alt ? undefined : {
                        options: [loopOption(s), ...recipeOptions],
                        value: s.refRecipeId,
                        onSelect: id => selectRecipe(s, id),
                    }}
                />
            )}
            <div style={{ display: 'flex', gap: 4 }}>
                <input value={s.inputNote} onChange={e => updateStep(s.key, {
                    inputNote: e.target.value, ...(e.target.value.trim() ? {} : { keptStarterIds: [] }),
                })}
                    placeholder={s.moveId || s.refRecipeId ? 'メモ(目押し等)' : 'メモ(技を選ばず、メモだけの手順にもできます)'}
                    style={{ flex: 1, minWidth: 0 }} />
                <button onClick={() => move(s.key, -1)} disabled={!canUp}
                    aria-label={`この${unit}を上へ`} title={`この${unit}を上へ${note}`}>▲</button>
                <button onClick={() => move(s.key, 1)} disabled={!canDown}
                    aria-label={`この${unit}を下へ`} title={`この${unit}を下へ${note}`}>▼</button>
                <button onClick={() => addNext(s.key)} title="この手順の次に足す">＋続き</button>
                <button onClick={() => addNext(s.parentKey)} title="ここから別の続きに分かれる手順を足す">＋分岐</button>
                <button onClick={() => removeStep(s.key)} title="この手順と、その後の手順を消す">×</button>
            </div>
        </div>
        )
    }

    // 手順を木の形で並べる。分岐した枝は、それぞれ入れ物に入れて1段ずらし、線でつなぐ。
    // 縦線は入れ物の上端から下端(続きの手順や、その先の分岐も含む)まで通す。
    // 入れ物は display: flow-root にして、最後の行の下の余白(marginBottom)も高さに含め、線が次の枝まで切れないようにする
    const renderLevel = (parentKey: string): ReactNode[] => {
        const kids = childrenOf(parentKey)
        if (kids.length <= 1) return kids.flatMap(s => [row(s), ...renderLevel(s.key)])
        return kids.map((s, i) => {
            const last = i === kids.length - 1
            return (
                <div key={s.key} style={{ position: 'relative', display: 'flow-root', paddingLeft: BRANCH_INDENT }}>
                    {!last && <span aria-hidden style={branchVerticalStyle()} />}
                    {row(s, last ? 'last' : 'mid')}
                    {renderLevel(s.key)}
                </div>
            )
        })
    }

    return (
        <div style={{ ...oneColumn, gap: 8, padding: 12, border: '1px solid #8884', borderRadius: 8 }}>
            {r && <strong>編集中: {r.title}</strong>}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <select value={kind} onChange={e => setKind(e.target.value as Kind)} aria-label="種別">
                    {Object.entries(KIND_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <select value={position} onChange={e => setPosition(e.target.value as Position)} aria-label="位置">
                    {Object.entries(POSITION_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
            </div>

            {/* 当たり方: 複数選べる。最低1つは必要なので、最後の1つは外せない。
                ボタンは見出しの右側の中だけで折り返し、2行目もボタンの位置にそろえる */}
            <div role="group" aria-label="当たり方" style={{ display: 'flex', gap: 4, alignItems: 'baseline' }}>
                <span style={{ fontSize: 12, opacity: 0.7, flexShrink: 0 }}>当たり方</span>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', flex: 1, minWidth: 0 }}>
                    {ALL_CONTACTS.map(c => {
                        const on = contacts.includes(c)
                        return (
                            <button key={c} onClick={() => toggleContact(c)} aria-pressed={on}
                                disabled={on && contacts.length === 1} style={chipStyle(on)}>
                                {CONTACT_LABEL[c]}
                            </button>
                        )
                    })}
                </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label>ダメージ <input type="number" value={damage}
                    onChange={e => setDamage(e.target.value)} style={{ width: 80 }} /></label>
            </div>

            <input value={title} onChange={e => setTitle(e.target.value)}
                placeholder="タイトル(空欄なら手順から自動)" />

            <textarea value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="説明(使いどころ、注意点など)" rows={3} />

            {/* タグ: 押して付け外し。ないタグは下の欄から作る。「タグを整理」で削除モード */}
            {allTags && allTags.length > 0 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                    {allTags.map(t => manageTags ? (
                        <button key={t.id} onClick={() => deleteTag(t.id, t.name)} title="このタグを削除"
                            style={{ ...chipStyle(false), opacity: 1, borderStyle: 'dashed' }}>
                            #{t.name}({tagUsage?.get(t.id) ?? 0}) ×
                        </button>
                    ) : (
                        <button key={t.id} onClick={() => toggleTag(t.id)} aria-pressed={tagIds.includes(t.id)}
                            style={chipStyle(tagIds.includes(t.id))}>
                            #{t.name}
                        </button>
                    ))}
                    <button onClick={() => setManageTags(!manageTags)} style={{ fontSize: 12 }}>
                        {manageTags ? '整理を終わる' : 'タグを整理'}
                    </button>
                </div>
            )}
            {manageTags && (
                <div style={{ fontSize: 12, opacity: 0.8, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span>× で削除。( ) は付いているレシピの数です</span>
                    {unusedTagIds.length > 0 && (
                        <button onClick={deleteUnusedTags} style={{ fontSize: 12 }}>
                            使われていないタグをまとめて削除({unusedTagIds.length}件)
                        </button>
                    )}
                </div>
            )}
            <div style={{ display: 'flex', gap: 4 }}>
                <input value={newTag} onChange={e => setNewTag(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') addTag() }}
                    placeholder="新しいタグ(例: 対空後、確反)" style={{ flex: 1, minWidth: 0 }} />
                <button onClick={addTag} disabled={!newTag.trim()}>タグを追加</button>
            </div>

            <div>{renderLevel('')}</div>

            <div style={{ display: 'flex', gap: 8 }}>
                {/* 手順が1つもないときだけ。手順があれば、各行の「＋続き」で足す */}
                {steps.length === 0 && <button onClick={() => addNext('')}>最初の手順を追加</button>}
                <button onClick={save} disabled={steps.length === 0 || emptyStep || missingRef}>{r ? '更新' : '保存'}</button>
                {r && <button onClick={onDone}>キャンセル</button>}
            </div>
            {emptyStep && <span style={{ fontSize: 12, opacity: 0.7 }}>技もメモもない手順があります。どちらかを入れると保存できます</span>}
            {missingRef && <span style={{ fontSize: 12, opacity: 0.7 }}>削除されたレシピを参照している手順があります。選び直すか消すと保存できます</span>}
        </div>
    )
}
