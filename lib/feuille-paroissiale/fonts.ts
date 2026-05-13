// @ts-nocheck
import { Font } from '@react-pdf/renderer'
import path from 'path'

const FONT_DIR = path.join(process.cwd(), 'public', 'fonts', 'feuille')

let registered = false

export function registerFonts(): void {
  if (registered) return

  Font.register({
    family: 'EB Garamond',
    fonts: [
      { src: path.join(FONT_DIR, 'EBGaramond-Regular.ttf'), fontWeight: 400 },
      { src: path.join(FONT_DIR, 'EBGaramond-Italic.ttf'), fontWeight: 400, fontStyle: 'italic' },
      { src: path.join(FONT_DIR, 'EBGaramond-Bold.ttf'), fontWeight: 700 },
      {
        src: path.join(FONT_DIR, 'EBGaramond-BoldItalic.ttf'),
        fontWeight: 700,
        fontStyle: 'italic',
      },
    ],
  })

  Font.register({
    family: 'Inter',
    fonts: [
      { src: path.join(FONT_DIR, 'Inter-Regular.ttf'), fontWeight: 400 },
      { src: path.join(FONT_DIR, 'Inter-Medium.ttf'), fontWeight: 500 },
      { src: path.join(FONT_DIR, 'Inter-SemiBold.ttf'), fontWeight: 600 },
      { src: path.join(FONT_DIR, 'Inter-Bold.ttf'), fontWeight: 700 },
    ],
  })

  registered = true
}
