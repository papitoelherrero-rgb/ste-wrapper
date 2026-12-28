import { useState } from 'react'
import { CALIPERS, FILMS, FINISHES, PPF_PACKAGES, PRESETS, RIMS, TINTS } from '../data'
import { t } from '../i18n'
import { quoteRows, whatsappUrl } from '../quote'
import type { ConfigState, Lang, ServiceInfoId } from '../types'
import { InfoModal } from './InfoModal'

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

  return (
    <aside className={`side-panel ${open ? 'open' : ''}`}>
      <button type="button" className="drawer-handle" onClick={() => onOpen(!open)}>
        {open ? copy.closePanel : copy.openPanel}
      </button>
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
          <ServiceHead title={copy.wrap} infoId="wrap" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="swatch-grid">
            {FILMS.map((film) => (
              <button
                key={film.id}
                type="button"
                className={`swatch ${config.paintMode === 'wrap' && config.film === film.id ? 'active' : ''}`}
                onClick={() => onChange({ ...config, paintMode: 'wrap', film: film.id })}
              >
                <i style={{ background: film.color }} />
                <span>{copy.films[film.id]}</span>
              </button>
            ))}
          </div>
          <div className="chip-row">
            {FINISHES.map((finish) => (
              <button
                key={finish}
                type="button"
                className={config.paintMode === 'wrap' && config.finish === finish ? 'active' : ''}
                onClick={() => onChange({ ...config, paintMode: 'wrap', finish })}
              >
                {copy.finishes[finish]}
              </button>
            ))}
          </div>
        </section>

        <section className="stack">
          <ServiceHead title={copy.ppf} infoId="ppf" onInfo={setInfo} infoLabel={copy.infoLabel} />
          <div className="chip-row">
            {PPF_PACKAGES.map((pack) => (
              <button
                key={pack}
                type="button"
                className={config.paintMode === 'ppf' && config.ppf === pack ? 'active' : ''}
                onClick={() => onChange({ ...config, paintMode: 'ppf', ppf: pack })}
              >
                {copy.ppfPackages[pack]}
              </button>
            ))}
          </div>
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
              <div key={row.label}>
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
