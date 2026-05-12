import type { AppearancePrefs } from '@/lib/appearance/schema'

interface ThemePreviewProps {
  variant: AppearancePrefs['theme']
}

const THEMES = {
  light: {
    bg: '#fafaf8',
    surface: '#fff',
    text: '#181c19',
    accent: '#7a9e7e',
    border: '#e1e5df',
  },
  dark: {
    bg: '#181c19',
    surface: '#242924',
    text: '#e1e5df',
    accent: '#7a9e7e',
    border: '#2c3b31',
  },
  auto: null,
}

export function ThemePreview({ variant }: ThemePreviewProps) {
  const colors = variant === 'auto' ? THEMES.dark : THEMES[variant]

  return (
    <div
      aria-hidden="true"
      className="h-16 w-24 overflow-hidden rounded-lg border"
      style={{
        backgroundColor: colors.bg,
        borderColor: colors.border,
      }}
    >
      <div
        className="mx-2 mt-2 h-2 rounded-full opacity-40"
        style={{ backgroundColor: colors.text }}
      />
      <div
        className="mx-2 mt-1.5 h-4 rounded-md"
        style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }}
      >
        <div
          className="mt-1 ml-1 h-2 w-8 rounded-full"
          style={{ backgroundColor: colors.accent }}
        />
      </div>
      {variant === 'auto' ? (
        <div
          className="mx-2 mt-1 h-1 w-12 rounded-full opacity-30"
          style={{ backgroundColor: colors.text }}
        />
      ) : null}
    </div>
  )
}
