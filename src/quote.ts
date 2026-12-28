import { WHATSAPP_NUMBER } from './data'
import { t } from './i18n'
import type { ConfigState, Lang } from './types'

export function serviceLabel(lang: Lang, config: ConfigState): string {
  const copy = t(lang)
  if (config.paintMode === 'ppf') return `${copy.servicePpf} · ${copy.ppfPackages[config.ppf]}`
  if (config.paintMode === 'wrap') return copy.serviceWrap
  return copy.factoryPaint
}

export function quoteRows(lang: Lang, config: ConfigState): { label: string; value: string }[] {
  const copy = t(lang)
  const filmValue =
    config.paintMode === 'wrap'
      ? `${copy.films[config.film]} · ${copy.finishes[config.finish]}`
      : config.paintMode === 'ppf' && config.ppf === 'fullSatin'
        ? `${copy.films[config.film]} · ${copy.ppfPackages[config.ppf]}`
        : config.paintMode === 'ppf'
          ? `${copy.factoryPaint} · ${copy.ppfPackages[config.ppf]}`
          : copy.factoryPaint
  return [
    { label: copy.quoteModel, value: copy.models[config.model].name },
    { label: copy.quoteService, value: serviceLabel(lang, config) },
    { label: copy.quoteFilm, value: filmValue },
    { label: copy.quoteRoof, value: config.carbonRoof ? copy.yes : copy.no },
    { label: copy.quoteTint, value: copy.tints[config.tint] },
    { label: copy.quoteWheels, value: copy.rims[config.rims] },
    { label: copy.quoteCalipers, value: copy.calipers[config.calipers] },
    { label: copy.quoteDechrome, value: config.dechrome ? copy.yes : copy.no },
    { label: copy.quoteCeramic, value: config.ceramic ? copy.yes : copy.no },
  ]
}

export function whatsappUrl(lang: Lang, config: ConfigState): string {
  const copy = t(lang)
  const lines = [
    copy.waIntro,
    '',
    ...quoteRows(lang, config).map((row) => `${row.label}: ${row.value}`),
    '',
    copy.priceNote,
    '',
    copy.waClose,
  ]
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
}
