import type { Metadata, Viewport } from 'next'
import { Geist, Playfair_Display } from 'next/font/google'
import type { ReactNode } from 'react'

import { NavbarShell } from '../../components/navbar/navbar-shell'
import { getBranding } from '../../lib/payload/getBranding'
import '../globals.css'

const playfair = Playfair_Display({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
})

const geist = Geist({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  display: 'swap',
})

const HEX_RE = /^#[0-9a-fA-F]{6}$/

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding().catch(() => null)
  const appName = branding?.appName ?? 'Paroisse Nîmes Sud-Ouest'
  const description =
    branding?.metaDescription ?? 'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques'
  const ogImage = branding?.ogDefaultImageUrl ?? undefined

  return {
    title: { default: appName, template: `%s — ${appName}` },
    description,
    manifest: '/manifest.json',
    appleWebApp: {
      title: 'Nîmes Sud-Ouest Catho',
      capable: true,
      statusBarStyle: 'black-translucent',
      startupImage: [
        {
          url: '/icons/apple-splash-1125-2436.png',
          media:
            '(device-width: 1125px) and (device-height: 2436px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1136-640.png',
          media:
            '(device-width: 1136px) and (device-height: 640px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1170-2532.png',
          media:
            '(device-width: 1170px) and (device-height: 2532px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1179-2556.png',
          media:
            '(device-width: 1179px) and (device-height: 2556px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1206-2622.png',
          media:
            '(device-width: 1206px) and (device-height: 2622px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1242-2208.png',
          media:
            '(device-width: 1242px) and (device-height: 2208px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1242-2688.png',
          media:
            '(device-width: 1242px) and (device-height: 2688px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1260-2736.png',
          media:
            '(device-width: 1260px) and (device-height: 2736px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1284-2778.png',
          media:
            '(device-width: 1284px) and (device-height: 2778px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1290-2796.png',
          media:
            '(device-width: 1290px) and (device-height: 2796px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1320-2868.png',
          media:
            '(device-width: 1320px) and (device-height: 2868px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1334-750.png',
          media:
            '(device-width: 1334px) and (device-height: 750px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1488-2266.png',
          media:
            '(device-width: 1488px) and (device-height: 2266px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1536-2048.png',
          media:
            '(device-width: 1536px) and (device-height: 2048px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1620-2160.png',
          media:
            '(device-width: 1620px) and (device-height: 2160px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1640-2360.png',
          media:
            '(device-width: 1640px) and (device-height: 2360px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1668-2224.png',
          media:
            '(device-width: 1668px) and (device-height: 2224px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1668-2388.png',
          media:
            '(device-width: 1668px) and (device-height: 2388px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-1792-828.png',
          media:
            '(device-width: 1792px) and (device-height: 828px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2048-1536.png',
          media:
            '(device-width: 2048px) and (device-height: 1536px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2048-2732.png',
          media:
            '(device-width: 2048px) and (device-height: 2732px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2160-1620.png',
          media:
            '(device-width: 2160px) and (device-height: 1620px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2208-1242.png',
          media:
            '(device-width: 2208px) and (device-height: 1242px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2224-1668.png',
          media:
            '(device-width: 2224px) and (device-height: 1668px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2266-1488.png',
          media:
            '(device-width: 2266px) and (device-height: 1488px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2360-1640.png',
          media:
            '(device-width: 2360px) and (device-height: 1640px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2388-1668.png',
          media:
            '(device-width: 2388px) and (device-height: 1668px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2436-1125.png',
          media:
            '(device-width: 2436px) and (device-height: 1125px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2532-1170.png',
          media:
            '(device-width: 2532px) and (device-height: 1170px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2556-1179.png',
          media:
            '(device-width: 2556px) and (device-height: 1179px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2622-1206.png',
          media:
            '(device-width: 2622px) and (device-height: 1206px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2688-1242.png',
          media:
            '(device-width: 2688px) and (device-height: 1242px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2732-2048.png',
          media:
            '(device-width: 2732px) and (device-height: 2048px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2736-1260.png',
          media:
            '(device-width: 2736px) and (device-height: 1260px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2778-1284.png',
          media:
            '(device-width: 2778px) and (device-height: 1284px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2796-1290.png',
          media:
            '(device-width: 2796px) and (device-height: 1290px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-2868-1320.png',
          media:
            '(device-width: 2868px) and (device-height: 1320px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-640-1136.png',
          media:
            '(device-width: 640px) and (device-height: 1136px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-750-1334.png',
          media:
            '(device-width: 750px) and (device-height: 1334px) and (-webkit-device-pixel-ratio: 2)',
        },
        {
          url: '/icons/apple-splash-828-1792.png',
          media:
            '(device-width: 828px) and (device-height: 1792px) and (-webkit-device-pixel-ratio: 2)',
        },
      ],
    },
    openGraph: {
      title: appName,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#7A9E7E',
  viewportFit: 'cover',
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const branding = await getBranding().catch(() => null)
  const primaryOverride =
    branding?.colorPrimaryOverride && HEX_RE.test(branding.colorPrimaryOverride)
      ? branding.colorPrimaryOverride
      : null
  const accentOverride =
    branding?.colorAccentOverride && HEX_RE.test(branding.colorAccentOverride)
      ? branding.colorAccentOverride
      : null

  const overrideCss =
    primaryOverride || accentOverride
      ? `:root{${primaryOverride ? `--color-primary:${primaryOverride};` : ''}${
          accentOverride ? `--color-accent:${accentOverride};` : ''
        }}`
      : null

  return (
    <html lang="fr" suppressHydrationWarning className={`${playfair.variable} ${geist.variable}`}>
      <head>
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var stored = null;
                try { stored = localStorage.getItem('theme'); } catch (e) {}
                var prefersDark = false;
                try { prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
                var theme = stored || (prefersDark ? 'dark' : 'light');
                document.documentElement.setAttribute('data-theme', theme);
              } catch (e) {}
            `,
          }}
        />
        {overrideCss ? <style dangerouslySetInnerHTML={{ __html: overrideCss }} /> : null}
      </head>
      <body className="antialiased">
        <main
          id="main-content"
          tabIndex={-1}
          className="min-h-screen pb-[calc(72px+env(safe-area-inset-bottom))] focus:outline-none md:pb-[calc(88px+env(safe-area-inset-bottom))]"
          style={{ viewTransitionName: 'page-content' }}
        >
          {children}
        </main>
        <NavbarShell />
      </body>
    </html>
  )
}
