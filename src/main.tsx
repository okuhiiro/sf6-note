import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { migrateLegacyData } from './legacyMigration'

// 旧い名前で保存したデータを引き継いでから、画面を出す(失敗しても画面は出す)
migrateLegacyData().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
