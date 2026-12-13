import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import '@fontsource/jost/400.css'
import { SettingsProvider } from './settings/SettingsProvider'
import './i18n' // Initializes the translations before the first render.
import { preloadImages } from './utils/preloadImages'
import { MARKER_IMAGES } from './data/asset/MarkerAsset.ts'
import { ABILITY_ASSETS } from './data/asset/AbilityAsset.ts'

createRoot(document.getElementById('root')!).render(
  <SettingsProvider>
    <App />
  </SettingsProvider>
)

// Once the first render is done: what can appear in any game (highlights,
// ability icons). The images tied to the characters of a game (pieces,
// portraits, end of game illustration) are loaded with that game, see
// useGameAssets and useEndGameAssets.
preloadImages([
  [
    ...Object.values(MARKER_IMAGES),
    ...Object.values(ABILITY_ASSETS),
  ],
])
