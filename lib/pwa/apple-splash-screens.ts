interface StartupImage {
  url: string
  media: string
}

const splash = (url: string, w: number, h: number): StartupImage => ({
  url,
  media: `(device-width: ${String(w)}px) and (device-height: ${String(h)}px) and (-webkit-device-pixel-ratio: 2)`,
})

export const appleSplashScreens: StartupImage[] = [
  splash('/icons/apple-splash-1125-2436.png', 1125, 2436),
  splash('/icons/apple-splash-1136-640.png', 1136, 640),
  splash('/icons/apple-splash-1170-2532.png', 1170, 2532),
  splash('/icons/apple-splash-1179-2556.png', 1179, 2556),
  splash('/icons/apple-splash-1206-2622.png', 1206, 2622),
  splash('/icons/apple-splash-1242-2208.png', 1242, 2208),
  splash('/icons/apple-splash-1242-2688.png', 1242, 2688),
  splash('/icons/apple-splash-1260-2736.png', 1260, 2736),
  splash('/icons/apple-splash-1284-2778.png', 1284, 2778),
  splash('/icons/apple-splash-1290-2796.png', 1290, 2796),
  splash('/icons/apple-splash-1320-2868.png', 1320, 2868),
  splash('/icons/apple-splash-1334-750.png', 1334, 750),
  splash('/icons/apple-splash-1488-2266.png', 1488, 2266),
  splash('/icons/apple-splash-1536-2048.png', 1536, 2048),
  splash('/icons/apple-splash-1620-2160.png', 1620, 2160),
  splash('/icons/apple-splash-1640-2360.png', 1640, 2360),
  splash('/icons/apple-splash-1668-2224.png', 1668, 2224),
  splash('/icons/apple-splash-1668-2388.png', 1668, 2388),
  splash('/icons/apple-splash-1792-828.png', 1792, 828),
  splash('/icons/apple-splash-2048-1536.png', 2048, 1536),
  splash('/icons/apple-splash-2048-2732.png', 2048, 2732),
  splash('/icons/apple-splash-2160-1620.png', 2160, 1620),
  splash('/icons/apple-splash-2208-1242.png', 2208, 1242),
  splash('/icons/apple-splash-2224-1668.png', 2224, 1668),
  splash('/icons/apple-splash-2266-1488.png', 2266, 1488),
  splash('/icons/apple-splash-2360-1640.png', 2360, 1640),
  splash('/icons/apple-splash-2388-1668.png', 2388, 1668),
  splash('/icons/apple-splash-2436-1125.png', 2436, 1125),
  splash('/icons/apple-splash-2532-1170.png', 2532, 1170),
  splash('/icons/apple-splash-2556-1179.png', 2556, 1179),
  splash('/icons/apple-splash-2622-1206.png', 2622, 1206),
  splash('/icons/apple-splash-2688-1242.png', 2688, 1242),
  splash('/icons/apple-splash-2732-2048.png', 2732, 2048),
  splash('/icons/apple-splash-2736-1260.png', 2736, 1260),
  splash('/icons/apple-splash-2778-1284.png', 2778, 1284),
  splash('/icons/apple-splash-2796-1290.png', 2796, 1290),
  splash('/icons/apple-splash-2868-1320.png', 2868, 1320),
  splash('/icons/apple-splash-640-1136.png', 640, 1136),
  splash('/icons/apple-splash-750-1334.png', 750, 1334),
  splash('/icons/apple-splash-828-1792.png', 828, 1792),
]
