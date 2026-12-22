import { useState } from 'react'
import RecipesPage from './RecipesPage'
import TacticsPage from './TacticsPage'
import MovesPage from './MovesPage'
import SettingsPage from './SettingsPage'
import { CHARACTERS, loadCharacterId, saveCharacterId, type CharacterId } from './characters'

type Page = 'recipes' | 'tactics' | 'moves' | 'settings'

export default function App() {
  const [page, setPage] = useState<Page>('recipes')
  const [characterId, setCharacterId] = useState<CharacterId>(loadCharacterId)

  const changeCharacter = (id: CharacterId) => {
    setCharacterId(id)
    saveCharacterId(id)
  }

  // main の width: 100% がないと、中身の最小幅まで広がってスマホで横にはみ出すことがある
  return (
    <main style={{ padding: 16, width: '100%', maxWidth: 640, margin: '0 auto', boxSizing: 'border-box' }}>
      <h1>SF6 ノート</h1>
      <nav style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={() => setPage('tactics')} disabled={page === 'tactics'}>立ち回り</button>
        <button onClick={() => setPage('recipes')} disabled={page === 'recipes'}>レシピ</button>
        <button onClick={() => setPage('moves')} disabled={page === 'moves'}>技マスタ</button>
        <button onClick={() => setPage('settings')} disabled={page === 'settings'}>設定</button>
        <select
          value={characterId}
          onChange={e => changeCharacter(e.target.value as CharacterId)}
          aria-label="キャラクター"
          style={{ marginLeft: 'auto' }}
        >
          {CHARACTERS.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </nav>
      {page === 'recipes' && <RecipesPage key={characterId} characterId={characterId} />}
      {page === 'tactics' && <TacticsPage key={characterId} characterId={characterId} />}
      {page === 'moves' && <MovesPage key={characterId} characterId={characterId} />}
      {page === 'settings' && <SettingsPage />}
    </main>
  )
}