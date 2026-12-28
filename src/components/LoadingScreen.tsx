import { useEffect, useState } from 'react'
import { MODELS } from '../data'
import { t } from '../i18n'
import type { Lang, ModelId } from '../types'
import { Emblem } from './Emblem'

export function LoadingScreen({
  lang,
  model,
  progress,
}: {
  lang: Lang
  model: ModelId
  progress: number
}) {
  const copy = t(lang)
  const [tip, setTip] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setTip((value) => (value + 1) % copy.tips.length), 2800)
    return () => window.clearInterval(id)
  }, [copy.tips.length])

  const pct = Math.round(Math.min(100, Math.max(0, progress)))

  return (
    <section className="loading-screen" style={{ backgroundImage: `url(${MODELS[model].photo})` }}>
      <div className="loading-shade" />
      <div className="loading-content">
        <Emblem />
        <p className="kicker">{copy.models[model].name}</p>
        <h1>{copy.loadingLabel}</h1>
        <div className="progress-track" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} role="progressbar">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="progress-meta">
          <span>{pct}%</span>
          <span>{copy.models[model].badge}</span>
        </div>
        <p className="tip">{copy.tips[tip]}</p>
      </div>
    </section>
  )
}
