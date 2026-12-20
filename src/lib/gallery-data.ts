export interface GalleryEntry {
  /** Asset file name under src/lib/assets/gallery/, resolved to build-time
   *  optimized sources by gallery-images.ts. Also the entry's stable identity
   *  for keyed each-blocks. */
  file: string;
  caption: string;
  /** Intrinsic aspect ratio (width / height). Drives the carousel slide width so
   *  each photo is shown whole, at its natural shape — no cropping, no letterbox. */
  ratio: GalleryRatio;
}

// The CSP-safe carousel renders one static class per supported intrinsic ratio.
// Keeping the allowed values in the type makes a new ratio a build-time change
// instead of a render-path exception or a silent pre-hydration layout fallback.
export type GalleryRatio = 1.333 | 0.75 | 0.563 | 0.709;

export const galleryEntries: readonly GalleryEntry[] = [
  {
    file: 'koldinghus.jpg',
    caption: 'Koldinghus — aftenen hvor vi blev kærester',
    ratio: 1.333
  },
  {
    file: 'kiel.jpg',
    caption: 'Kiel — vores første getaway sammen',
    ratio: 0.75
  },
  {
    file: 'syvaarsoerne-toerklaede.jpg',
    caption: 'Syvårsøerne - En vintergåtur som nyforelskede',
    ratio: 0.75
  },
  {
    file: 'strand.jpg',
    caption: 'Gammelbro Camping - En romantisk aften ved Aarøsund strand',
    ratio: 1.333
  },
  {
    file: 'hygge-sommerhus.jpg',
    caption: 'Ebeltoft - En stille stund i sommerhus med familien Damm',
    ratio: 0.75
  },
  {
    file: 'pickaback-sommerhus.jpg',
    caption: 'Ebeltoft - Lidt spas på Nikolais fødselsdag',
    ratio: 0.75
  },
  {
    file: 'skotland-fly.jpg',
    caption: 'Kastrup Lufthavn - klar til et eventyr i Skotland',
    ratio: 1.333
  },
  {
    file: 'skotland-faengsel.jpg',
    caption: 'Skotland - Bag tremmerne i Dunvegan Castle',
    ratio: 1.333
  },
  {
    file: 'skye-storr.jpg',
    caption: 'Skotland - En regnfuld dag på Man of Storr på Isle of Skye',
    ratio: 0.75
  },
  {
    file: 'kongesoe-morgekaabe.jpg',
    caption: 'Königsee - På vej i poolen med bjergene i baggrunden',
    ratio: 0.563
  },
  {
    file: 'kroatien-baad.jpg',
    caption: 'Kroatien - En romantisk sejltur',
    ratio: 0.75
  },
  {
    file: 'plitvice.jpg',
    caption: 'Kroatien - En smuk dag i Plitvice nationalpark',
    ratio: 0.75
  },
  {
    file: 'orangeri.jpg',
    caption: 'Kolding - En hyggelig frokost i geografisk have',
    ratio: 1.333
  },
  {
    file: 'andreas-bryllup.jpg',
    caption: 'Sønder Omme - En dag i bryllupsselskab',
    ratio: 0.75
  },
  {
    file: 'amsterdam.jpg',
    caption: 'Amsterdam - Forlovet 💍',
    ratio: 0.563
  },
  {
    file: 'tyrsting.jpg',
    caption: 'Tyrsting - En gåtur i skinnende omgivelser 💍',
    ratio: 0.75
  },
  {
    file: 'madsbjerg-legepark.jpg',
    caption: 'Madsbjerg legepark - En hyggelig dag med familien',
    ratio: 0.709
  },
  {
    file: 'zakynthos-heste.jpg',
    caption: 'Zakynthos - En ridetur i havet',
    ratio: 0.75
  },
  {
    file: 'zakynthos-pool.jpg',
    caption: 'Zakynthos - En fjollet aften ved vores suites private pool',
    ratio: 0.75
  }
];
