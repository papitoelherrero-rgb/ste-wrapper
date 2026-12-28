import { useEffect, useMemo, useState } from 'react'
import {
  CALIPERS,
  DESIGN_DEFAULTS,
  DESIGN_FINISH,
  DESIGNS,
  FILM_GROUPS,
  FILMS,
  FINISHES,
  PPF_PACKAGES,
  PRESETS,
  RIMS,
  TINTS,
  applySurfacePatch,
} from '../data'
import { t } from '../i18n'
import { quoteRows, whatsappUrl } from '../quote'
import { paintDesignThumb } from '../three/liveryArt'
import { ZONE_IDS } from '../three/zones'
import type { ConfigState, DesignColors, DesignId, Lang, ServiceInfoId, SurfaceSpec, ZoneId } from '../types'
import { InfoModal } from './InfoModal'

function DesignThumb({ design, colors }: { design: Exclude<DesignId, 'none'>; colors: DesignColors }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 420
    canvas.height = 220
    paintDesignThumb(canvas, design, colors)
    setSrc(canvas.toDataURL('image/png'))
  }, [design, colors])
  return src ? <img src={src} alt="" /> : <span className="design-thumb-fallback" />
}

function ServiceHead({
  title,
  infoId,
  onInfo,
  infoLabel,
}: {
  title: string
  infoId: ServiceInfoId
  onInfo: (id: ServiceInfoId) => void
  infoLabel: string
}) {
  return (
    <div className="service-head">
      <h2>{title}</h2>
      <button type="button" className="info-btn" aria-label={infoLabel} onClick={() => onInfo(infoId)}>
        ℹ️
      </button>
    </div>
  )
}

function activeSurface(config: ConfigState): SurfaceSpec {
  if (config.coverage === 'whole') return config.whole
  return config.zones[config.selectedZones[0] ?? 'body']
}

export function SidePanel({
  lang,
  config,
  open,
  onOpen,
  onChange,
  onPreset,
  onReset,
}: {
  lang: Lang
  config: ConfigState
  open: boolean
  onOpen: (open: boolean) => void
  onChange: (next: ConfigState) => void
  onPreset: (id: string) => void
  onReset: () => void
}) {
  const copy = t(lang)
  const [info, setInfo] = useState<ServiceInfoId | null>(null)
  const surface = useMemo(() => activeSurface(config), [config])

  const patchSurface = (patch: Partial<SurfaceSpec>) => onChange(applySurfacePatch(config, patch))

  const toggleZone = (zone: ZoneId) => {
    const selected = config.selectedZones.includes(zone)
      ? config.selectedZones.filter((item) => item !== zone)
      : [...config.selectedZones, zone]
    onChange({ ...config, selectedZones: selected.length ? selected : [zone] })
  }

  return (
    <aside className={`side-panel ${open ? 'open' : ''}`}>
      <div className="drawer-head">
        <button type="button" className="drawer-grip" aria-label={copy.closePanel} onClick={() => onOpen(false)} />
        <div className="drawer-title-row">
          <span className="drawer-title">{copy.customize}</span>
          <button type="button" className="drawer-close" onClick={() => onOpen(false)}>
            <span aria-hidden="true">✕</span>
            {copy.closePanel}
          </button>
        </div>
      </div>
      <div className="panel-body">
        <section className="stack">
          <ServiceHead title={copy.presetsTitle} infoId="presets" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="preset-row">
            {PRESETS.map((preset) => (
              <button key={preset.id} type="button" className="preset-card" onClick={() => onPreset(preset.id)}>
                <strong>{copy.presets[preset.id as keyof typeof copy.presets]}</strong>
              </button>
            ))}
          </div>
          <button type="button" className="ghost-btn" onClick={onReset}>
            {copy.reset}
          </button>
        </section>

        <section className="stack">
          <ServiceHead title={copy.coverageTitle} infoId="coverage" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="mode-toggle">
            <button
              type="button"
              className={config.coverage === 'whole' ? 'active' : ''}
              onClick={() => onChange({ ...config, coverage: 'whole' })}
            >
              {copy.wholeCar}
            </button>
            <button
              type="button"
              className={config.coverage === 'zones' ? 'active' : ''}
              onClick={() => onChange({ ...config, coverage: 'zones' })}
            >
              {copy.byZone}
            </button>
          </div>
          {config.coverage === 'zones' && (
            <>
              <p className="hint">{copy.zoneHint}</p>
              <div className="zone-grid">
                {ZONE_IDS.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    className={config.selectedZones.includes(zone) ? 'active' : ''}
                    onClick={() => toggleZone(zone)}
                  >
                    {copy.zones[zone]}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="stack">
          <ServiceHead title={copy.wrap} infoId="wrap" onInfo={setInfo} infoLabel={copy.infoLabel} />
          {FILM_GROUPS.map((group) => (
            <div key={group.id} className="stack tight">
              <h3>{copy.filmGroups[group.id]}</h3>
              <div className="swatch-grid">
                {group.films.map((id) => {
                  const film = FILMS.find((item) => item.id === id)!
                  return (
                    <button
                      key={film.id}
                      type="button"
                      className={`swatch ${surface.paintMode === 'wrap' && surface.film === film.id ? 'active' : ''}`}
                      onClick={() => patchSurface({ paintMode: 'wrap', film: film.id })}
                    >
                      <i style={{ background: film.color }} />
                      <span>{copy.films[film.id]}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
          <div className="chip-row">
            {FINISHES.map((finish) => (
              <button
                key={finish}
                type="button"
                className={surface.paintMode === 'wrap' && surface.finish === finish ? 'active' : ''}
                onClick={() => patchSurface({ paintMode: 'wrap', finish })}
              >
                {copy.finishes[finish]}
              </button>
            ))}
          </div>
        </section>

        <section className="stack">
          <ServiceHead title={copy.designsTitle} infoId="designs" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="design-grid">
            {DESIGNS.map((design) => {
              const id = design as Exclude<DesignId, 'none'>
              const colors = DESIGN_DEFAULTS[id]
              return (
                <button
                  key={design}
                  type="button"
                  className={`design-card ${surface.paintMode === 'design' && surface.design === design ? 'active' : ''}`}
                  onClick={() =>
                    patchSurface({
                      paintMode: 'design',
                      design,
                      colors: { ...colors },
                      finish: DESIGN_FINISH[id],
                    })
                  }
                >
                  <DesignThumb design={id} colors={colors} />
                  <strong>{copy.designs[design]}</strong>
                  <span>{copy.designBlurbs[id]}</span>
                </button>
              )
            })}
          </div>
          {surface.paintMode === 'design' && surface.design !== 'none' && (
            <div className="color-pickers">
              {(['primary', 'secondary', 'accent'] as const).map((key) => (
                <label key={key}>
                  <span>
                    {key === 'primary' ? copy.designPrimary : key === 'secondary' ? copy.designSecondary : copy.designAccent}
                  </span>
                  <input
                    type="color"
                    value={surface.colors[key]}
                    onChange={(event) =>
                      patchSurface({
                        paintMode: 'design',
                        design: surface.design as DesignId,
                        colors: { ...surface.colors, [key]: event.target.value },
                      })
                    }
                  />
                </label>
              ))}
            </div>
          )}
        </section>

        <section className="stack">
          <ServiceHead title={copy.ppf} infoId="ppf" onInfo={setInfo} infoLabel={copy.infoLabel} />
          {config.coverage === 'whole' ? (
            <div className="chip-row">
              {PPF_PACKAGES.map((pack) => (
                <button
                  key={pack}
                  type="button"
                  className={config.whole.paintMode === 'ppf' && config.ppfPackage === pack ? 'active' : ''}
                  onClick={() =>
                    onChange(
                      applySurfacePatch(
                        { ...config, ppfPackage: pack },
                        { paintMode: 'ppf', ppf: pack === 'fullSatin' ? 'satin' : 'gloss' },
                      ),
                    )
                  }
                >
                  {copy.ppfPackages[pack]}
                </button>
              ))}
            </div>
          ) : (
            <div className="chip-row">
              {(['gloss', 'satin'] as const).map((pack) => (
                <button
                  key={pack}
                  type="button"
                  className={surface.paintMode === 'ppf' && surface.ppf === pack ? 'active' : ''}
                  onClick={() => patchSurface({ paintMode: 'ppf', ppf: pack })}
                >
                  {copy.zonePpf[pack]}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="stack">
          <ServiceHead title={copy.carbonRoof} infoId="carbonRoof" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <button
            type="button"
            className={`list-btn ${config.carbonRoof ? 'active' : ''}`}
            onClick={() => onChange({ ...config, carbonRoof: !config.carbonRoof })}
          >
            {config.carbonRoof ? copy.yes : copy.no}
          </button>
        </section>

        <section className="stack">
          <ServiceHead title={copy.glassTitle} infoId="tint" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="chip-row">
            {TINTS.map((tint) => (
              <button
                key={tint}
                type="button"
                className={config.tint === tint ? 'active' : ''}
                onClick={() => onChange({ ...config, tint })}
              >
                {copy.tints[tint]}
              </button>
            ))}
          </div>
        </section>

        <section className="stack">
          <ServiceHead title={copy.dechrome} infoId="dechrome" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <button
            type="button"
            className={`list-btn ${config.dechrome ? 'active' : ''}`}
            onClick={() => onChange({ ...config, dechrome: !config.dechrome })}
          >
            {config.dechrome ? copy.yes : copy.no}
          </button>
        </section>

        <section className="stack">
          <ServiceHead title={copy.ceramic} infoId="ceramic" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <button
            type="button"
            className={`list-btn ${config.ceramic ? 'active' : ''}`}
            onClick={() => onChange({ ...config, ceramic: !config.ceramic })}
          >
            {config.ceramic ? copy.yes : copy.no}
          </button>
        </section>

        <section className="stack">
          <ServiceHead title={copy.wheelsTitle} infoId="wheels" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="chip-row">
            {RIMS.map((rim) => (
              <button
                key={rim}
                type="button"
                className={config.rims === rim ? 'active' : ''}
                onClick={() => onChange({ ...config, rims: rim })}
              >
                {copy.rims[rim]}
              </button>
            ))}
          </div>
        </section>

        <section className="stack">
          <ServiceHead title={copy.calipersTitle} infoId="calipers" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="chip-row">
            {CALIPERS.map((caliper) => (
              <button
                key={caliper}
                type="button"
                className={config.calipers === caliper ? 'active' : ''}
                onClick={() => onChange({ ...config, calipers: caliper })}
              >
                {copy.calipers[caliper]}
              </button>
            ))}
          </div>
        </section>

        <section className="stack">
          <h2>{copy.quoteTitle}</h2>
          <dl className="quote-list">
            {quoteRows(lang, config).map((row) => (
              <div key={`${row.label}-${row.value}`}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="price-note">{copy.priceNote}</p>
          <a className="whatsapp-btn" href={whatsappUrl(lang, config)} target="_blank" rel="noreferrer">
            {copy.whatsapp}
          </a>
          <p className="demo-note">{copy.demoNote}</p>
          <p className="credit">{copy.modelCredit}</p>
        </section>
      </div>
      {info && <InfoModal lang={lang} service={info} onClose={() => setInfo(null)} />}
    </aside>
  )
}
