import type { Lang } from '../types'
import { Emblem } from './Emblem'

export function Header({
  lang,
  onToggleLang,
  onHome,
  changeLabel,
  onChangeModel,
}: {
  lang: Lang
  onToggleLang: () => void
  onHome?: () => void
  changeLabel?: string
  onChangeModel?: () => void
}) {
  return (
    <header className="topbar">
      <button className="brand-btn" onClick={onHome} type="button" aria-label="Ste Wrapper">
        <Emblem compact />
      </button>
      <div className="topbar-right">
        {onChangeModel && changeLabel && (
          <button type="button" className="model-pill" onClick={onChangeModel}>
            {changeLabel}
          </button>
        )}
        <div className="lang-toggle" role="group" aria-label="Language">
          <button type="button" className={lang === 'it' ? 'active' : ''} onClick={() => lang !== 'it' && onToggleLang()}>
            IT
          </button>
          <span>|</span>
          <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => lang !== 'en' && onToggleLang()}>
            EN
          </button>
        </div>
      </div>
    </header>
  )
}
