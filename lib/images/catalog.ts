/**
 * Catalogue des illustrations libres de droits (curation 2026-06-10).
 * Fichiers dans public/images/illustrations/ : `<slug>.webp` (1400-1600w)
 * et `<slug>-sm.webp` (640w). Toute utilisation passe par ce catalogue —
 * jamais de chemin d'image en dur dans les composants.
 *
 * Licences CC : l'attribution est rendue sur /mentions-legales (section
 * crédits photographiques) — ne pas supprimer une entrée sans retirer
 * l'image correspondante.
 */

export interface IllustrationEntry {
  /** Chemin public de la version large (1400-1600w) */
  src: string
  /** Chemin public de la version 640w (cartes, vignettes) */
  srcSm: string
  alt: string
  /** Largeur/hauteur de la version large (ratio pour next/image) */
  width: number
  height: number
  credit: string
  license: string
  sourceUrl: string
}

function entry(
  slug: string,
  alt: string,
  width: number,
  height: number,
  credit: string,
  license: string,
  sourceUrl: string,
): IllustrationEntry {
  return {
    src: `/images/illustrations/${slug}.webp`,
    srcSm: `/images/illustrations/${slug}-sm.webp`,
    alt,
    width,
    height,
    credit,
    license,
    sourceUrl,
  }
}

export const ILLUSTRATIONS = {
  vitrail: entry(
    'vitrail',
    'Lumière colorée traversant les vitraux d’une église',
    1536,
    2048,
    'Bea (WordPress Photos)',
    'CC0',
    'https://wordpress.org/photos/photo/20067cb196/',
  ),
  senanque: entry(
    'senanque',
    'Abbaye Notre-Dame de Sénanque derrière un champ de lavande',
    1600,
    729,
    'Hawobo (Wikimedia Commons)',
    'CC BY-SA 3.0',
    'https://commons.wikimedia.org/wiki/File:Abbaye_de_S%C3%A9nanque_Juillet_2011.jpg',
  ),
  pontDuGard: entry(
    'pont-du-gard',
    'Le Pont du Gard au soleil couchant',
    1600,
    1071,
    'Wikimedia Commons',
    'CC BY-SA 3.0',
    'https://commons.wikimedia.org/wiki/File:Pont_du_Gard_aqueduct_at_sunset_(sat10mar2012-18.24h).jpg',
  ),
  oliviersVanGogh: entry(
    'oliviers-van-gogh',
    'Oliveraie, peinture de Vincent van Gogh (Saint-Rémy, 1889)',
    1600,
    1288,
    'Vincent van Gogh — Göteborgs konstmuseum',
    'Domaine public (photo CC BY 4.0)',
    'https://commons.wikimedia.org/wiki/File:Van_Gogh,_Vincent_-_Olive_Grove,_Saint-R%C3%A9my_-_Gothenburg.jpg',
  ),
  ciergesLourdes: entry(
    'cierges-lourdes',
    'Cierges votifs allumés dans la nuit à Lourdes',
    1600,
    1067,
    'Wikimedia Commons',
    'CC BY-SA 2.0',
    'https://commons.wikimedia.org/wiki/File:Votive_candles_in_Lourdes_at_night.jpg',
  ),
  maisonCarree: entry(
    'maison-carree',
    'La Maison Carrée à Nîmes sous un ciel nuageux',
    1600,
    872,
    'Wikimedia Commons',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Maison_Carree_in_Nimes_(5).jpg',
  ),
  lavandeValensole: entry(
    'lavande-valensole',
    'Champ de lavande sur le plateau de Valensole',
    1600,
    1200,
    'Wikimedia Commons',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Lavender_field_in_Valensole.jpg',
  ),
  nefRomane: entry(
    'nef-romane',
    'Nef romane baignée de lumière chaude',
    1600,
    1072,
    'Jules & Jenny (Wikimedia Commons)',
    'CC BY 2.0',
    'https://commons.wikimedia.org/w/index.php?curid=71397076',
  ),
  cheminLumiere: entry(
    'chemin-lumiere',
    'Rayons de lumière du matin à travers les arbres sur un chemin',
    1400,
    1867,
    'Sergei Gussev (Wikimedia Commons)',
    'CC BY 2.0',
    'https://commons.wikimedia.org/w/index.php?curid=176589847',
  ),
  croixCierges: entry(
    'croix-cierges',
    'Crucifix et cierges allumés contre un mur de pierre blanche',
    1400,
    2494,
    'Concord (Wikimedia Commons)',
    'CC BY-SA 3.0',
    'https://commons.wikimedia.org/w/index.php?curid=7297306',
  ),
} as const satisfies Record<string, IllustrationEntry>

export type IllustrationKey = keyof typeof ILLUSTRATIONS
