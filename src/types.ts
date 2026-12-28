export type Lang = 'it' | 'en'

export type ModelId = 'm2' | 'c63' | 'urus'

export type Screen = 'select' | 'loading' | 'config'

export type CameraView = 'threeQuarter' | 'front' | 'side' | 'rear' | 'roof'

export type CoverageMode = 'whole' | 'zones'

export type PaintMode = 'factory' | 'wrap' | 'ppf' | 'design'

export type PpfPackage = 'fullGloss' | 'fullSatin' | 'frontKit'

export type ZonePpf = 'gloss' | 'satin'

export type FinishId = 'gloss' | 'satin' | 'matte' | 'metallic' | 'chrome'

export type FilmId =
  | 'satinBlack'
  | 'iceWhite'
  | 'nardoGrey'
  | 'satinSilver'
  | 'midnightBlue'
  | 'rossoCorsa'
  | 'rossoFuoco'
  | 'bordeaux'
  | 'crimsonMatte'
  | 'satinRedChrome'
  | 'acidGreen'
  | 'violaParsifae'
  | 'arancioBorealis'
  | 'rivieraBlue'
  | 'mintTiffany'
  | 'emeraldSatin'
  | 'champagneBronze'
  | 'midnightChameleon'
  | 'marshGreen'
  | 'petrolGreen'

export type FilmGroup = 'signature' | 'reds' | 'exotic'

export type DesignId =
  | 'none'
  | 'amgF1'
  | 'pandemGeo'
  | 'tiffanyDrift'
  | 'saetta95'
  | 'splitHalf'
  | 'starlight'

export type ZoneId =
  | 'hood'
  | 'body'
  | 'roof'
  | 'rearQuarter'
  | 'trunk'
  | 'frontBumper'
  | 'rearBumper'
  | 'mirrors'
  | 'wheels'

export type TintId = 'clear' | 'light' | 'medium' | 'privacy'

export type RimId = 'stock' | 'glossBlack' | 'satinBlack' | 'gunmetal' | 'silver' | 'bronze'

export type CaliperId = 'stock' | 'red' | 'yellow' | 'cyan' | 'black'

export type ServiceInfoId =
  | 'presets'
  | 'coverage'
  | 'wrap'
  | 'designs'
  | 'ppf'
  | 'carbonRoof'
  | 'tint'
  | 'dechrome'
  | 'ceramic'
  | 'wheels'
  | 'calipers'

export interface DesignColors {
  primary: string
  secondary: string
  accent: string
}

export interface SurfaceSpec {
  paintMode: PaintMode
  film: FilmId
  finish: FinishId
  ppf: ZonePpf
  design: DesignId
  colors: DesignColors
}

export interface ConfigState {
  model: ModelId
  coverage: CoverageMode
  selectedZones: ZoneId[]
  whole: SurfaceSpec
  zones: Record<ZoneId, SurfaceSpec>
  ppfPackage: PpfPackage
  carbonRoof: boolean
  tint: TintId
  dechrome: boolean
  ceramic: boolean
  rims: RimId
  calipers: CaliperId
}

export interface FilmSwatch {
  id: FilmId
  color: string
  contrast: string
  group: FilmGroup
  chameleon?: boolean
}
