export type Lang = 'it' | 'en'

export type ModelId = 'm2' | 'c63' | 'urus'

export type Screen = 'select' | 'loading' | 'config'

export type CameraView = 'threeQuarter' | 'front' | 'side' | 'rear' | 'roof'

export type PaintMode = 'factory' | 'wrap' | 'ppf'

export type PpfPackage = 'fullGloss' | 'fullSatin' | 'frontKit'

export type FinishId = 'gloss' | 'satin' | 'matte' | 'metallic' | 'chrome'

export type FilmId =
  | 'satinSilver'
  | 'satinRedChrome'
  | 'satinBlack'
  | 'iceWhite'
  | 'marshGreen'
  | 'petrolGreen'
  | 'nardoGrey'
  | 'midnightBlue'

export type TintId = 'clear' | 'light' | 'medium' | 'privacy'

export type RimId = 'stock' | 'glossBlack' | 'satinBlack' | 'gunmetal' | 'silver' | 'bronze'

export type CaliperId = 'stock' | 'red' | 'yellow' | 'cyan' | 'black'

export type ServiceInfoId =
  | 'presets'
  | 'wrap'
  | 'ppf'
  | 'carbonRoof'
  | 'tint'
  | 'dechrome'
  | 'ceramic'
  | 'wheels'
  | 'calipers'

export interface ConfigState {
  model: ModelId
  paintMode: PaintMode
  ppf: PpfPackage
  film: FilmId
  finish: FinishId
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
}
