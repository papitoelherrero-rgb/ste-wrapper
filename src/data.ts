import type {
  CaliperId,
  ConfigState,
  FilmId,
  FilmSwatch,
  FinishId,
  ModelId,
  PpfPackage,
  RimId,
  TintId,
} from './types'

export const WHATSAPP_NUMBER = '393495845021'

export const MODEL_URLS: Record<ModelId, string> = {
  m2: '/models/bmw-m2.glb',
  c63: '/models/amg-c63s.glb',
  urus: '/models/urus.glb',
}

export const FILMS: FilmSwatch[] = [
  { id: 'satinSilver', color: '#c5c8ce', contrast: '#8d9198' },
  { id: 'satinRedChrome', color: '#9a1c28', contrast: '#5c1018' },
  { id: 'satinBlack', color: '#1a1a1c', contrast: '#0c0c0d' },
  { id: 'iceWhite', color: '#e7eef2', contrast: '#c5d0d6' },
  { id: 'marshGreen', color: '#3f4a38', contrast: '#2a3326' },
  { id: 'petrolGreen', color: '#0e4d45', contrast: '#08332e' },
  { id: 'nardoGrey', color: '#8b9096', contrast: '#6c7176' },
  { id: 'midnightBlue', color: '#15233f', contrast: '#0c1628' },
]

export const FINISHES: FinishId[] = ['gloss', 'satin', 'matte', 'metallic', 'chrome']

export const TINTS: TintId[] = ['clear', 'light', 'medium', 'privacy']

export const RIMS: RimId[] = ['stock', 'glossBlack', 'satinBlack', 'gunmetal', 'silver', 'bronze']

export const CALIPERS: CaliperId[] = ['stock', 'red', 'yellow', 'cyan', 'black']

export const PPF_PACKAGES: PpfPackage[] = ['fullGloss', 'fullSatin', 'frontKit']

export const MODELS: Record<
  ModelId,
  { photo: string; factory: string; accent: string; length: number }
> = {
  m2: { photo: '/photos/m2.jpg', factory: '#c44a12', accent: '#E11D2E', length: 4.58 },
  c63: { photo: '/photos/c63.jpg', factory: '#2a2d31', accent: '#c8ccd1', length: 4.75 },
  urus: { photo: '/photos/urus.jpg', factory: '#ff4a00', accent: '#f0c419', length: 5.13 },
}

export const RIM_COLORS: Record<Exclude<RimId, 'stock'>, { color: string; metalness: number; roughness: number }> = {
  glossBlack: { color: '#111114', metalness: 0.85, roughness: 0.18 },
  satinBlack: { color: '#1c1c1f', metalness: 0.45, roughness: 0.52 },
  gunmetal: { color: '#5c6168', metalness: 0.9, roughness: 0.32 },
  silver: { color: '#c9ced4', metalness: 0.95, roughness: 0.22 },
  bronze: { color: '#8a6232', metalness: 0.88, roughness: 0.3 },
}

export const CALIPER_COLORS: Record<Exclude<CaliperId, 'stock'>, string> = {
  red: '#d3122a',
  yellow: '#f0c400',
  cyan: '#00D9EA',
  black: '#141416',
}

export const TINT_LOOK: Record<TintId, { opacity: number; color: string; transmission: number }> = {
  clear: { opacity: 0.16, color: '#d5e4ee', transmission: 0.9 },
  light: { opacity: 0.4, color: '#7f96a6', transmission: 0.52 },
  medium: { opacity: 0.7, color: '#24313a', transmission: 0.22 },
  privacy: { opacity: 0.92, color: '#07090c', transmission: 0.04 },
}

export function filmById(id: FilmId): FilmSwatch {
  return FILMS.find((film) => film.id === id) ?? FILMS[0]
}

export function defaultConfig(model: ModelId): ConfigState {
  return {
    model,
    paintMode: 'factory',
    ppf: 'fullGloss',
    film: model === 'urus' ? 'satinBlack' : model === 'c63' ? 'satinRedChrome' : 'satinSilver',
    finish: 'gloss',
    carbonRoof: false,
    tint: 'clear',
    dechrome: false,
    ceramic: false,
    rims: 'stock',
    calipers: 'stock',
  }
}

export const PRESETS: { id: string; model: ModelId; apply: () => ConfigState }[] = [
  {
    id: 'm2silver',
    model: 'm2',
    apply: () => ({
      ...defaultConfig('m2'),
      paintMode: 'wrap',
      film: 'satinSilver',
      finish: 'satin',
      carbonRoof: true,
      tint: 'privacy',
      dechrome: true,
      rims: 'glossBlack',
      calipers: 'red',
    }),
  },
  {
    id: 'amgRed',
    model: 'c63',
    apply: () => ({
      ...defaultConfig('c63'),
      paintMode: 'wrap',
      film: 'satinRedChrome',
      finish: 'chrome',
      tint: 'medium',
      dechrome: true,
      ceramic: true,
      rims: 'glossBlack',
      calipers: 'red',
    }),
  },
  {
    id: 'urusStealth',
    model: 'urus',
    apply: () => ({
      ...defaultConfig('urus'),
      paintMode: 'ppf',
      ppf: 'fullSatin',
      film: 'satinBlack',
      finish: 'satin',
      tint: 'privacy',
      dechrome: true,
      ceramic: true,
      rims: 'bronze',
      calipers: 'yellow',
    }),
  },
  {
    id: 'm2Nardo',
    model: 'm2',
    apply: () => ({
      ...defaultConfig('m2'),
      paintMode: 'wrap',
      film: 'nardoGrey',
      finish: 'gloss',
      tint: 'medium',
      dechrome: true,
      ceramic: true,
      rims: 'gunmetal',
      calipers: 'black',
    }),
  },
]
