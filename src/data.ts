import type {
  CaliperId,
  ConfigState,
  DesignColors,
  DesignId,
  FilmId,
  FilmSwatch,
  FinishId,
  ModelId,
  PpfPackage,
  RimId,
  SurfaceSpec,
  TintId,
  ZoneId,
} from './types'
import { ZONE_IDS } from './three/zones'

export const WHATSAPP_NUMBER = '393495845021'

export const MODEL_URLS: Record<ModelId, string> = {
  m2: '/models/bmw-m2.glb',
  c63: '/models/amg-c63s.glb',
  urus: '/models/urus.glb',
}

export const FILMS: FilmSwatch[] = [
  { id: 'satinBlack', color: '#1a1a1c', contrast: '#0c0c0d', group: 'signature' },
  { id: 'iceWhite', color: '#e7eef2', contrast: '#c5d0d6', group: 'signature' },
  { id: 'nardoGrey', color: '#8b9096', contrast: '#6c7176', group: 'signature' },
  { id: 'satinSilver', color: '#c5c8ce', contrast: '#8d9198', group: 'signature' },
  { id: 'midnightBlue', color: '#15233f', contrast: '#0c1628', group: 'signature' },
  { id: 'rossoCorsa', color: '#c8102e', contrast: '#7a0a1c', group: 'reds' },
  { id: 'rossoFuoco', color: '#e23b2f', contrast: '#8f1d16', group: 'reds' },
  { id: 'bordeaux', color: '#6b1d2a', contrast: '#3d1018', group: 'reds' },
  { id: 'crimsonMatte', color: '#8e1b2c', contrast: '#54101a', group: 'reds' },
  { id: 'satinRedChrome', color: '#9a1c28', contrast: '#5c1018', group: 'reds' },
  { id: 'acidGreen', color: '#b6f23a', contrast: '#6d9418', group: 'exotic' },
  { id: 'violaParsifae', color: '#5b2d8e', contrast: '#34185a', group: 'exotic' },
  { id: 'arancioBorealis', color: '#ff6a13', contrast: '#b34408', group: 'exotic' },
  { id: 'rivieraBlue', color: '#1f6fbf', contrast: '#123f70', group: 'exotic' },
  { id: 'mintTiffany', color: '#7fe0d4', contrast: '#3aa89c', group: 'exotic' },
  { id: 'emeraldSatin', color: '#0f6b4c', contrast: '#08402d', group: 'exotic' },
  { id: 'champagneBronze', color: '#b08a57', contrast: '#6e5432', group: 'exotic' },
  { id: 'midnightChameleon', color: '#1a2744', contrast: '#6b3fa0', group: 'exotic', chameleon: true },
  { id: 'marshGreen', color: '#3f4a38', contrast: '#2a3326', group: 'exotic' },
  { id: 'petrolGreen', color: '#0e4d45', contrast: '#08332e', group: 'exotic' },
]

export const FILM_GROUPS: { id: FilmSwatch['group']; films: FilmId[] }[] = [
  { id: 'signature', films: FILMS.filter((film) => film.group === 'signature').map((film) => film.id) },
  { id: 'reds', films: FILMS.filter((film) => film.group === 'reds').map((film) => film.id) },
  { id: 'exotic', films: FILMS.filter((film) => film.group === 'exotic').map((film) => film.id) },
]

export const FINISHES: FinishId[] = ['gloss', 'satin', 'matte', 'metallic', 'chrome']

export const DESIGNS: DesignId[] = ['amgF1', 'pandemGeo', 'tiffanyDrift', 'saetta95', 'splitHalf', 'starlight']

export const DESIGN_DEFAULTS: Record<Exclude<DesignId, 'none'>, DesignColors> = {
  amgF1: { primary: '#4A4E54', secondary: '#72E3C9', accent: '#0B0D10' },
  pandemGeo: { primary: '#F4F6F9', secondary: '#1A56C6', accent: '#121A44' },
  tiffanyDrift: { primary: '#969DA8', secondary: '#7BE8CE', accent: '#E8EEF5' },
  saetta95: { primary: '#C41612', secondary: '#FFD026', accent: '#F57B1E' },
  splitHalf: { primary: '#111114', secondary: '#c8102e', accent: '#e7eef2' },
  starlight: { primary: '#070914', secondary: '#dce7ff', accent: '#7a5cff' },
}

export const DESIGN_FINISH: Record<Exclude<DesignId, 'none'>, FinishId> = {
  amgF1: 'satin',
  pandemGeo: 'gloss',
  tiffanyDrift: 'metallic',
  saetta95: 'gloss',
  splitHalf: 'gloss',
  starlight: 'gloss',
}

export const TINTS: TintId[] = ['clear', 'light', 'medium', 'privacy']

export const RIMS: RimId[] = ['stock', 'glossBlack', 'satinBlack', 'gunmetal', 'silver', 'bronze']

export const CALIPERS: CaliperId[] = ['stock', 'red', 'yellow', 'cyan', 'black']

export const PPF_PACKAGES: PpfPackage[] = ['fullGloss', 'fullSatin', 'frontKit']

export const MODELS: Record<
  ModelId,
  { photo: string; factory: string; accent: string; length: number; width: number; height: number }
> = {
  m2: { photo: '/photos/m2.jpg', factory: '#c44a12', accent: '#E11D2E', length: 4.58, width: 1.89, height: 1.41 },
  c63: { photo: '/photos/c63.jpg', factory: '#2a2d31', accent: '#c8ccd1', length: 4.75, width: 1.88, height: 1.44 },
  urus: { photo: '/photos/urus.jpg', factory: '#ff4a00', accent: '#f0c419', length: 5.13, width: 2.02, height: 1.64 },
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

export function defaultSurface(model: ModelId): SurfaceSpec {
  return {
    paintMode: 'factory',
    film: model === 'urus' ? 'arancioBorealis' : model === 'c63' ? 'satinBlack' : 'rossoCorsa',
    finish: 'gloss',
    ppf: 'gloss',
    design: 'none',
    colors: { ...DESIGN_DEFAULTS.splitHalf },
  }
}

export function cloneSurface(surface: SurfaceSpec): SurfaceSpec {
  return { ...surface, colors: { ...surface.colors } }
}

export function defaultZones(model: ModelId): Record<ZoneId, SurfaceSpec> {
  const base = defaultSurface(model)
  return Object.fromEntries(ZONE_IDS.map((zone) => [zone, cloneSurface(base)])) as Record<ZoneId, SurfaceSpec>
}

export function defaultConfig(model: ModelId): ConfigState {
  return {
    model,
    coverage: 'whole',
    selectedZones: ['hood'],
    whole: defaultSurface(model),
    zones: defaultZones(model),
    ppfPackage: 'fullGloss',
    carbonRoof: false,
    tint: 'clear',
    dechrome: false,
    ceramic: false,
    rims: 'stock',
    calipers: 'stock',
  }
}

export function surfaceForZone(config: ConfigState, zone: ZoneId): SurfaceSpec {
  if (zone === 'wheels') {
    if (config.coverage === 'zones') return config.zones.wheels
    return defaultSurface(config.model)
  }
  if (config.coverage === 'whole') {
    if (config.whole.paintMode === 'ppf' && config.ppfPackage === 'frontKit') {
      if (zone === 'hood' || zone === 'frontBumper' || zone === 'mirrors') {
        return { ...config.whole, paintMode: 'ppf', ppf: 'gloss' }
      }
      return { ...defaultSurface(config.model), film: config.whole.film }
    }
    return config.whole
  }
  return config.zones[zone]
}

function withWhole(config: ConfigState, patch: Partial<SurfaceSpec>): ConfigState {
  const whole = { ...config.whole, ...patch, colors: { ...(patch.colors ?? config.whole.colors) } }
  const zones = { ...config.zones }
  for (const zone of ZONE_IDS) {
    if (zone === 'wheels') continue
    zones[zone] = cloneSurface(whole)
  }
  return { ...config, whole, zones }
}

export function applySurfacePatch(config: ConfigState, patch: Partial<SurfaceSpec>): ConfigState {
  if (config.coverage === 'whole') return withWhole(config, patch)
  const zones = { ...config.zones }
  for (const zone of config.selectedZones) {
    zones[zone] = { ...zones[zone], ...patch, colors: { ...(patch.colors ?? zones[zone].colors) } }
  }
  return { ...config, zones }
}

export function applyPresetLook(model: ModelId, recipe: Partial<ConfigState> & { whole?: SurfaceSpec }): ConfigState {
  const base = defaultConfig(model)
  const whole = recipe.whole ? cloneSurface(recipe.whole) : cloneSurface(base.whole)
  const zones = defaultZones(model)
  for (const zone of ZONE_IDS) {
    zones[zone] = cloneSurface(recipe.zones?.[zone] ?? (zone === 'wheels' ? defaultSurface(model) : whole))
  }
  return {
    ...base,
    ...recipe,
    model,
    whole,
    zones,
    selectedZones: recipe.selectedZones ?? base.selectedZones,
  }
}

export const PRESETS: { id: string; apply: (model: ModelId) => ConfigState }[] = [
  {
    id: 'm2silver',
    apply: (model) =>
      applyPresetLook(model, {
        coverage: 'whole',
        whole: {
          paintMode: 'wrap',
          film: 'satinSilver',
          finish: 'satin',
          ppf: 'gloss',
          design: 'none',
          colors: { ...DESIGN_DEFAULTS.splitHalf },
        },
        carbonRoof: true,
        tint: 'privacy',
        dechrome: true,
        rims: 'glossBlack',
        calipers: 'red',
      }),
  },
  {
    id: 'amgRed',
    apply: (model) =>
      applyPresetLook(model, {
        coverage: 'whole',
        whole: {
          paintMode: 'wrap',
          film: 'satinRedChrome',
          finish: 'chrome',
          ppf: 'gloss',
          design: 'none',
          colors: { ...DESIGN_DEFAULTS.saetta95 },
        },
        tint: 'medium',
        dechrome: true,
        ceramic: true,
        rims: 'glossBlack',
        calipers: 'red',
      }),
  },
  {
    id: 'urusStealth',
    apply: (model) =>
      applyPresetLook(model, {
        coverage: 'whole',
        whole: {
          paintMode: 'ppf',
          film: 'satinBlack',
          finish: 'satin',
          ppf: 'satin',
          design: 'none',
          colors: { ...DESIGN_DEFAULTS.starlight },
        },
        ppfPackage: 'fullSatin',
        tint: 'privacy',
        dechrome: true,
        ceramic: true,
        rims: 'bronze',
        calipers: 'yellow',
      }),
  },
  {
    id: 'm2Nardo',
    apply: (model) =>
      applyPresetLook(model, {
        coverage: 'whole',
        whole: {
          paintMode: 'wrap',
          film: 'nardoGrey',
          finish: 'gloss',
          ppf: 'gloss',
          design: 'none',
          colors: { ...DESIGN_DEFAULTS.amgF1 },
        },
        tint: 'medium',
        dechrome: true,
        ceramic: true,
        rims: 'gunmetal',
        calipers: 'black',
      }),
  },
  {
    id: 'saetta',
    apply: (model) =>
      applyPresetLook(model, {
        coverage: 'whole',
        whole: {
          paintMode: 'design',
          film: 'rossoCorsa',
          finish: 'metallic',
          ppf: 'gloss',
          design: 'saetta95',
          colors: { ...DESIGN_DEFAULTS.saetta95 },
        },
        tint: 'medium',
        dechrome: true,
        rims: 'glossBlack',
        calipers: 'yellow',
      }),
  },
  {
    id: 'starlight',
    apply: (model) =>
      applyPresetLook(model, {
        coverage: 'whole',
        whole: {
          paintMode: 'design',
          film: 'midnightBlue',
          finish: 'gloss',
          ppf: 'gloss',
          design: 'starlight',
          colors: { ...DESIGN_DEFAULTS.starlight },
        },
        tint: 'privacy',
        ceramic: true,
        rims: 'satinBlack',
        calipers: 'cyan',
      }),
  },
]
