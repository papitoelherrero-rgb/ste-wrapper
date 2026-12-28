import { t } from './i18n'
import { WHATSAPP_NUMBER } from './data'
import type { ConfigState, Lang, SurfaceSpec, ZoneId } from './types'
import { ZONE_IDS } from './three/zones'

export function surfaceLabel(lang: Lang, surface: SurfaceSpec, factory: boolean): string {
  const copy = t(lang)
  if (surface.paintMode === 'design' && surface.design !== 'none') {
    return `${copy.designs[surface.design]} · ${copy.finishes[surface.finish]}`
  }
  if (surface.paintMode === 'wrap') return `${copy.films[surface.film]} · ${copy.finishes[surface.finish]}`
  if (surface.paintMode === 'ppf') {
    return surface.ppf === 'satin'
      ? `${copy.films[surface.film]} · ${copy.ppfPackages.fullSatin}`
      : `${factory ? copy.factoryPaint : copy.films[surface.film]} · ${copy.ppfPackages.fullGloss}`
  }
  return copy.factoryPaint
}

function zoneChanged(config: ConfigState, zone: ZoneId): boolean {
  const surface = config.zones[zone]
  return surface.paintMode !== 'factory'
}

export function quoteRows(lang: Lang, config: ConfigState): { label: string; value: string }[] {
  const copy = t(lang)
  const rows: { label: string; value: string }[] = [
    { label: copy.quoteModel, value: copy.models[config.model].name },
    { label: copy.quoteCoverage, value: config.coverage === 'whole' ? copy.wholeCar : copy.byZone },
  ]

  if (config.coverage === 'whole') {
    rows.push({
      label: copy.quoteService,
      value:
        config.whole.paintMode === 'ppf'
          ? `${copy.servicePpf} · ${copy.ppfPackages[config.ppfPackage]}`
          : config.whole.paintMode === 'design'
            ? copy.serviceDesign
            : config.whole.paintMode === 'wrap'
              ? copy.serviceWrap
              : copy.factoryPaint,
    })
    rows.push({ label: copy.quoteFilm, value: surfaceLabel(lang, config.whole, true) })
  } else {
    const customized = ZONE_IDS.filter((zone) => zoneChanged(config, zone))
    if (customized.length === 0) {
      rows.push({ label: copy.quoteZones, value: copy.factoryPaint })
    } else {
      for (const zone of customized) {
        rows.push({ label: copy.zones[zone], value: surfaceLabel(lang, config.zones[zone], true) })
      }
    }
  }

  rows.push(
    { label: copy.quoteRoof, value: config.carbonRoof ? copy.yes : copy.no },
    { label: copy.quoteTint, value: copy.tints[config.tint] },
    { label: copy.quoteWheels, value: copy.rims[config.rims] },
    { label: copy.quoteCalipers, value: copy.calipers[config.calipers] },
    { label: copy.quoteDechrome, value: config.dechrome ? copy.yes : copy.no },
    { label: copy.quoteCeramic, value: config.ceramic ? copy.yes : copy.no },
  )
  return rows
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
