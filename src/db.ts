import Dexie, { type EntityTable } from 'dexie'

export interface Recipe {
    id?: number
    title: string
    kind: 'combo' | 'link' | 'setplay'
    createdAt: number
}

export const db = new Dexie('sf6-combo') as Dexie & {
    recipes: EntityTable<Recipe, 'id'>
}

db.version(1).stores({
    recipes: '++id, kind, createdAt',
})