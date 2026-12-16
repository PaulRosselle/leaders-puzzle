import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
// Latin subset only: the app is in French and English. The other subsets
// (cyrillic, latin-ext) would otherwise be emitted and precached for nothing.
import '@fontsource/jost/latin-400.css'
import { SettingsProvider } from './settings/SettingsProvider'
import './i18n' // Initializes the translations before the first render.
import { preloadImages } from './utils/preloadImages'
import { MARKER_IMAGES } from './data/asset/MarkerAsset.ts'
import { ABILITY_ASSETS } from './data/asset/AbilityAsset.ts'
import { BOARD_ASSETS } from './data/board/BoardAsset.ts'
import skullIcon from './assets/icons/skull.svg'
import { installStylusTapFix } from './utils/stylusTap'

// Quick Apple Pencil taps that iPadOS Safari does not turn into a click.
installStylusTapFix()

createRoot(document.getElementById('root')!).render(
  <SettingsProvider>
    <App />
  </SettingsProvider>
)

// Once the first render is done:
//  1. what can appear in any game: highlights, ability icons, and the skull of
//     the defeated leader (a CSS mask, otherwise only requested when the end of
//     game animation starts, so it could appear late);
//  2. every board background: switching it in the settings shows it at once.
// The images tied to the characters of a game (pieces, portraits, end of game
// illustration) are loaded with that game, see useGameAssets and useEndGameAssets.
preloadImages([
  [
    ...Object.values(MARKER_IMAGES),
    ...Object.values(ABILITY_ASSETS),
    skullIcon,
  ],
  Object.values(BOARD_ASSETS),
])