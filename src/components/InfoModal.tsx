import { t } from '../i18n'
import type { Lang, ServiceInfoId } from '../types'

export function InfoModal({
  lang,
  service,
  onClose,
}: {
  lang: Lang
  service: ServiceInfoId
  onClose: () => void
}) {
  const copy = t(lang)
  const info = copy.info[service]

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="info-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-info-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label={copy.closeInfo}>
          ×
        </button>
        <p className="kicker">{copy.infoLabel}</p>
        <h2 id="service-info-title">{info.title}</h2>
        <p>{info.body}</p>
        <ul>
          {info.benefits.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
