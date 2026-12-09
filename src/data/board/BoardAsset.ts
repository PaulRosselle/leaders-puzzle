import { BoardBackground } from "./BoardBackground";

import boardDefault from '../../assets/boards/board.webp'
import boardDark from '../../assets/boards/board_dark.webp'

export const BOARD_ASSETS: Record<BoardBackground, string> = {
    [BoardBackground.Default]: boardDefault,
    [BoardBackground.Dark]: boardDark,
}