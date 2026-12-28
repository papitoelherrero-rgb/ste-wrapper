import { MODELS } from '../data'
import { t } from '../i18n'
import type { Lang, ModelId } from '../types'

const ORDER: ModelId[] = ['m2', 'c63', 'urus']

export function ModelSelect({ lang, onPick }: { lang: Lang; onPick: (model: ModelId) => void }) {
  const copy = t(lang)
  return (
    <section className="select-screen">
      <p className="kicker">{copy.selectKicker}</p>
      <h1>{copy.selectTitle}</h1>
      <p className="subtitle">{copy.selectSubtitle}</p>
      <div className="model-grid">
        {ORDER.map((id) => (
          <button key={id} type="button" className="model-card" onClick={() => onPick(id)}>
            <img src={MODELS[id].photo} alt={copy.models[id].name} />
            <div className="model-meta">
              <span className="badge">{copy.models[id].badge}</span>
              <strong>{copy.models[id].name}</strong>
            </div>
          </button>
        ))}
      </div>
      <p className="credit">{copy.photoCredit}</p>
      <p className="credit">{copy.modelCredit}</p>
    </section>
  )
}
