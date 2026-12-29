import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'
import { whatsappUrl } from '../quote'
import { StudioScene, isCaptureMode, type StudioFrame } from '../three/StudioScene'
import type { CameraView, ConfigState, Lang } from '../types'
import { SidePanel } from './SidePanel'

function captureView(): CameraView {
  if (!isCaptureMode()) return 'threeQuarter'
  const view = new URLSearchParams(window.location.search).get('view')
  if (view === 'front' || view === 'side' || view === 'rear' || view === 'roof' || view === 'threeQuarter') return view
  return 'threeQuarter'
}

const VIEWS: CameraView[] = ['threeQuarter', 'front', 'side', 'rear', 'roof']

function useMobileLayout() {
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 900px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 900px)')
    const onChange = () => setMobile(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return mobile
}

export function Configurator({
  lang,
  config,
  panelOpen,
  onPanel,
  onChange,
  onPreset,
  onReset,
  onChangeModel,
  onSceneReady,
}: {
  lang: Lang
  config: ConfigState
  panelOpen: boolean
  onPanel: (open: boolean) => void
  onChange: (next: ConfigState) => void
  onPreset: (id: string) => void
  onReset: () => void
  onChangeModel: () => void
  onSceneReady?: () => void
}) {
  const copy = t(lang)
  const mobile = useMobileLayout()
  const viewportRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<CameraView>(() => captureView())
  const [viewNonce, setViewNonce] = useState(0)
  const frame: StudioFrame = mobile ? (panelOpen ? 'half' : 'full') : 'desktop'
  const editorOpen = mobile && panelOpen

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    if (!mobile) {
      viewport.style.height = ''
      return
    }
    const screen = viewport.closest('.config-screen')
    const full = screen?.clientHeight || window.innerHeight
    const from = viewport.getBoundingClientRect().height || full
    const to = editorOpen ? Math.round(full * 0.51) : full
    const started = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 520)
      const eased = t * t * (3 - 2 * t)
      viewport.style.height = `${from + (to - from) * eased}px`
      if (t < 1) raf = window.requestAnimationFrame(tick)
      else viewport.style.height = editorOpen ? '51dvh' : '100dvh'
    }
    raf = window.requestAnimationFrame(tick)
    const settle = window.setTimeout(() => {
      viewport.style.height = editorOpen ? '51dvh' : '100dvh'
      window.dispatchEvent(new Event('resize'))
    }, 640)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(settle)
    }
  }, [mobile, editorOpen])

  const pickView = (id: CameraView) => {
    setView(id)
    setViewNonce((value) => value + 1)
  }

  return (
    <section className={`config-screen ${editorOpen ? 'editor-open' : ''}`} data-frame={frame} data-view={view} data-nonce={viewNonce}>
      <div className="viewport" ref={viewportRef}>
        <StudioScene config={config} view={view} viewNonce={viewNonce} frame={frame} onReady={onSceneReady} />
        <div className="camera-dock">
          <div className="view-pills">
            {VIEWS.map((id) => (
              <button key={id} type="button" className={view === id ? 'active' : ''} onClick={() => pickView(id)}>
                {copy.views[id]}
              </button>
            ))}
          </div>
          {!panelOpen && (
            <div className="dock-cta">
              <button type="button" className="customize-btn" onClick={() => onPanel(true)}>
                {copy.customize}
              </button>
              <a className="wa-compact" href={whatsappUrl(lang, config)} target="_blank" rel="noreferrer" aria-label={copy.whatsapp}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.34 4.94L2 22l5.38-1.4a10 10 0 0 0 4.66 1.18h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.96c-.24.68-1.4 1.26-1.94 1.34-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.18-4.93-4.37-.14-.2-1.15-1.53-1.15-2.92 0-1.39.73-2.07.99-2.35.26-.28.56-.35.75-.35h.54c.17 0 .4-.06.62.47.24.58.8 2 .87 2.14.07.14.12.31.02.5-.1.2-.14.31-.28.48-.14.16-.3.36-.42.48-.14.14-.28.29-.12.56.16.28.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.28.14.44.12.6-.07.16-.2.7-.81.88-1.09.19-.28.37-.23.62-.14.26.1 1.63.77 1.91.91.28.14.47.21.54.33.07.12.07.68-.17 1.36z"
                  />
                </svg>
              </a>
            </div>
          )}
        </div>
        <button type="button" className="change-model" onClick={onChangeModel}>
          {copy.changeModel}
        </button>
        <p className="orbit-hint">{copy.orbitHint}</p>
      </div>
      <SidePanel
        lang={lang}
        config={config}
        open={panelOpen}
        onOpen={onPanel}
        onChange={onChange}
        onPreset={onPreset}
        onReset={onReset}
      />
    </section>
  )
}
