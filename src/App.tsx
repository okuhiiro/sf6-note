import { useState } from 'react'
import RecipesPage from './RecipesPage'
import MovesPage from './MovesPage'
import SettingsPage from './SettingsPage'

type Page = 'recipes' | 'moves' | 'settings'

export default function App() {
  const [page, setPage] = useState<Page>('recipes')

  return (
    <main style={{ padding: 16, maxWidth: 640, margin: '0 auto' }}>
      <h1>SF6 コンボノート</h1>
      <nav style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={() => setPage('recipes')} disabled={page === 'recipes'}>レシピ</button>
        <button onClick={() => setPage('moves')} disabled={page === 'moves'}>技マスタ</button>
        <button onClick={() => setPage('settings')} disabled={page === 'settings'}>設定</button>
      </nav>
      {page === 'recipes' && <RecipesPage />}
      {page === 'moves' && <MovesPage />}
      {page === 'settings' && <SettingsPage />}
    </main>
  )
}