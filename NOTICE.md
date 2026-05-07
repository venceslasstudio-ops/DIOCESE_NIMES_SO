# NOTICE

## Liquid Glass Navbar (composants `components/navbar/`)

L'effet WebGL "liquid glass" et l'architecture du fallback CSS s'inspirent
de [`clayharmon/webgl-liquid-glass`](https://github.com/clayharmon/webgl-liquid-glass)
sous **licence MIT**, copyright © Clay Harmon.

L'implémentation présente dans ce dépôt est une **réécriture** en TypeScript
strict, adaptée à notre stack (Next.js 15 / React 19 / Tailwind 4) et à nos
exigences (WCAG AAA, fallback runtime, prefers-reduced-motion). Elle n'embarque
pas le code source du repo amont.

```
MIT License

Copyright (c) Clay Harmon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
```

## Solar Icon Set (inspiration)

Les icônes SVG inline de la navbar (`components/navbar/tab-icon.tsx`) sont des
réinterprétations stylistiques inspirées du [Solar Icon Set](https://solar-icons.com/)
(licence CC BY 4.0). Aucun fichier du set n'est embarqué : les paths sont
réécrits à la main.

---

## Librairies principales (licences notables)

| Librairie                                             | Licence    | Usage                           |
| ----------------------------------------------------- | ---------- | ------------------------------- |
| [Next.js](https://nextjs.org)                         | MIT        | Framework React (Vercel)        |
| [Payload CMS](https://payloadcms.com)                 | MIT        | CMS embarqué                    |
| [Supabase JS](https://supabase.com)                   | MIT        | Client DB/Auth/Storage          |
| [Tailwind CSS](https://tailwindcss.com)               | MIT        | Styling utilitaire              |
| [shadcn/ui](https://ui.shadcn.com)                    | MIT        | Composants UI (copie locale)    |
| [Radix UI](https://radix-ui.com)                      | MIT        | Primitives UI accessibles       |
| [Lucide React](https://lucide.dev)                    | ISC        | Icônes vectorielles             |
| [rrule.js](https://github.com/jkbrzt/rrule)           | MIT        | Calcul de récurrences iCalendar |
| [web-push](https://github.com/web-push-libs/web-push) | MPL-2.0    | Envoi de notifications Web Push |
| [Resend SDK](https://resend.com)                      | MIT        | Client email transactionnel     |
| [@logtail/next](https://betterstack.com)              | Apache-2.0 | Logs structurés                 |
| [Vitest](https://vitest.dev)                          | MIT        | Tests unitaires                 |
| [Playwright](https://playwright.dev)                  | Apache-2.0 | Tests E2E                       |
| [Zod](https://zod.dev)                                | MIT        | Validation de schémas           |

Les licences complètes sont disponibles dans les répertoires respectifs de `node_modules/`.

---

## Contenu liturgique

Les lectures du jour sont fournies par l'API [AELF](https://www.aelf.org) (Association Épiscopale
Liturgique pour les pays Francophones). Utilisation soumise aux conditions d'utilisation AELF.
