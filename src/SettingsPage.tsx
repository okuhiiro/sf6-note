import { useRef, useState, type ChangeEvent } from 'react'
import { clearAll, exportBackup, mergeBackup, parseBackup, replaceAll } from './backup'

type Mode = 'merge' | 'replace'

const note = { fontSize: 13, opacity: 0.8, margin: '4px 0 8px' }

export default function SettingsPage() {
    const fileRef = useRef<HTMLInputElement>(null)
    const modeRef = useRef<Mode>('merge') // どちらのボタンで読み込みを始めたか
    const [message, setMessage] = useState('')

    const onExport = async () => {
        const n = await exportBackup()
        setMessage(`レシピ ${n.recipes}件、技 ${n.moves}件を書き出しました`)
    }

    // ボタンを押したら、隠してあるファイル選択を開く
    const pickFile = (mode: Mode) => {
        modeRef.current = mode
        fileRef.current?.click()
    }

    const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = '' // 同じファイルを続けて選べるように
        if (!file) return

        try {
            const data = parseBackup(await file.text())
            const counts = `レシピ ${data.recipes.length}件、技 ${data.moves.length}件`

            if (modeRef.current === 'replace') {
                const ok = window.confirm(
                    `今のデータを全部消して、ファイルの内容(${counts})に置き換えます。\n` +
                    '立ち回りはファイルに含まれないため、消えて戻せません。\n\nよろしいですか?',
                )
                if (!ok) return
                await replaceAll(data)
                setMessage(`置き換えました(${counts})`)
            } else {
                const r = await mergeBackup(data)
                setMessage(
                    `取り込みました: レシピ 追加${r.added}件・更新${r.updated}件・` +
                    `手元が新しいため据え置き${r.kept}件 / 技 追加${r.addedMoves}件`,
                )
            }
        } catch (err) {
            setMessage(`読み込めませんでした: ${err instanceof Error ? err.message : String(err)}`)
        }
    }

    const onClear = async () => {
        const ok = window.confirm(
            '技マスタ・レシピ・手順・タグ・立ち回りをすべて削除します。元に戻せません。\n' +
            '必要なら先に「JSON を書き出す」で保存してください。\n\n削除してよろしいですか?',
        )
        if (!ok) return
        await clearAll()
        setMessage('すべてのデータを削除しました')
    }

    return (
        <section style={{ display: 'grid', gap: 24 }}>
            <div>
                <h2 style={{ fontSize: 18, margin: 0 }}>書き出し</h2>
                <p style={note}>技マスタ・レシピ・手順・タグをまとめて JSON ファイルに保存します。</p>
                <button onClick={onExport}>JSON を書き出す</button>
            </div>

            <div>
                <h2 style={{ fontSize: 18, margin: 0 }}>読み込み</h2>
                <p style={note}>
                    マージ: 同じデータは更新日時が新しいほうを残し、ないものを追加します。手元のデータは消えません。<br />
                    置き換え: 今のデータを全部消して、ファイルの内容に入れ替えます。
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => pickFile('merge')}>マージで読み込む</button>
                    <button onClick={() => pickFile('replace')}>置き換えで読み込む</button>
                </div>
                <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={onFile}
                    style={{ display: 'none' }}
                />
            </div>

            <div>
                <h2 style={{ fontSize: 18, margin: 0 }}>データの削除</h2>
                <p style={note}>この端末に保存した技マスタ・レシピ・手順・タグ・立ち回りをすべて削除します。元に戻せません。</p>
                <button onClick={onClear} style={{ color: '#d33', borderColor: '#d33' }}>すべてのデータを削除</button>
            </div>

            {message && <p role="status" style={{ margin: 0 }}>{message}</p>}
        </section>
    )
}
