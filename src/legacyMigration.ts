import Dexie from 'dexie'
import { db, defineDb, LEGACY_DB_NAME } from './db'

// アプリ名を変える前(sf6-combo)に保存したデータを、今の名前(sf6-note)のほうへ引き継ぐ。
// 起動のとき、画面を出す前に1回だけ呼ぶ。旧データがなければ何もしない

// localStorage のキー: [旧, 新]
const STORAGE_KEYS: [string, string][] = [
    ['sf6-combo-character', 'sf6-note-character'],
    ['sf6-combo-recipe-sort', 'sf6-note-recipe-sort'],
]

const migrateStorage = () => {
    try {
        for (const [oldKey, newKey] of STORAGE_KEYS) {
            const value = localStorage.getItem(oldKey)
            if (value === null) continue
            if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, value)
            localStorage.removeItem(oldKey)
        }
    } catch {
        // 保存先が使えなくても、設定が初期値に戻るだけ
    }
}

const TABLES = ['moves', 'recipes', 'steps', 'tags', 'recipeTags'] as const

// 旧 DB の中身を、新 DB に無い行だけ追加する(新しい側の行は上書きしない)。
// 件数を確かめられたら旧 DB を消す。途中で失敗したら旧 DB は残し、次の起動でやり直す
const migrateDb = async () => {
    if (!(await Dexie.exists(LEGACY_DB_NAME))) return

    // 旧 DB も今の形まで上げて読む(古い形のまま残っていても、既存のアップグレード処理が通る)
    const legacy = defineDb(LEGACY_DB_NAME)
    try {
        // 別の DB を待つあいだに新 DB の処理が閉じてしまわないよう、先に全部読んでから書く
        const rows = await Promise.all(TABLES.map(t => legacy.table(t).toArray() as Promise<{ id: string }[]>))

        await db.transaction('rw', TABLES.map(t => db.table(t)), async () => {
            for (const [i, name] of TABLES.entries()) {
                const table = db.table(name)
                const have = new Set(await table.toCollection().primaryKeys())
                await table.bulkAdd(rows[i].filter(r => !have.has(r.id)))
            }
        })

        // 旧 DB の行が、すべて新 DB にあることを確かめてから消す
        for (const [i, name] of TABLES.entries()) {
            const found = await db.table(name).bulkGet(rows[i].map(r => r.id))
            if (found.some(r => r === undefined)) throw new Error(`${name}: 引き継ぎ後に欠けている行があります`)
        }
    } catch (e) {
        legacy.close()
        throw e
    }
    legacy.close()
    // 別のタブが旧 DB を開いていると、消すのが待たされることがある。起動は待たせない
    void Dexie.delete(LEGACY_DB_NAME).catch(e => console.error('旧データの削除に失敗しました', e))
}

export const migrateLegacyData = async () => {
    migrateStorage()
    try {
        await migrateDb()
    } catch (e) {
        // 失敗しても起動は続ける。旧 DB は残るので、次の起動でやり直す
        console.error('旧データの引き継ぎに失敗しました', e)
    }
}
