import { useEffect, useMemo, useRef, useState } from 'react'
import { Configurator } from './components/Configurator'
import { Header } from './components/Header'
import { LoadingScreen } from './components/LoadingScreen'
import { ModelSelect } from './components/ModelSelect'
import { DESIGN_DEFAULTS, DESIGN_FINISH, MODEL_URLS, PRESETS, defaultConfig } from './data'
import type { ConfigState, DesignId, Lang, ModelId, Screen } from './types'
import './index.css'

const MIN_LOAD_MS = 1800

function captureQuery() {
  const params = new URLSearchParams(window.location.search)
  if (params.get('capture') !== '1') return null
  const model = params.get('model')
  const design = params.get('design')
  return {
    model: model === 'c63' || model === 'urus' || model === 'm2' ? model : 'm2',
    design: design as DesignId | null,
    panel: params.get('panel') === '1',
  }
}

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve()
    image.onerror = () => resolve()
    image.src = src
  })
}

function preloadModel(src: string): Promise<void> {
  return fetch(src).then(() => undefined).catch(() => undefined)
}

export default function App() {
  const [lang, setLang] = useState<Lang>('it')
  const [screen, setScreen] = useState<Screen>('select')
  const [model, setModel] = useState<ModelId>('m2')
  const [config, setConfig] = useState<ConfigState>(() => defaultConfig('m2'))
  const [progress, setProgress] = useState(0)
  const [panelOpen, setPanelOpen] = useState(true)
  const [sceneReady, setSceneReady] = useState(false)
  const capture = useMemo(() => captureQuery(), [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (!capture) return
    document.documentElement.dataset.capture = '1'
  }, [capture])

  const startLoad = (next: ModelId) => {
    setModel(next)
    setConfig(defaultConfig(next))
    setProgress(4)
    setSceneReady(false)
    setScreen('loading')
    setPanelOpen(capture ? capture.panel : window.innerWidth > 900)
  }

  const booted = useRef(false)
  useEffect(() => {
    if (!capture || booted.current) return
    booted.current = true
    startLoad(capture.model)
  }, [capture])

  useEffect(() => {
    if (!capture || screen !== 'config') return
    if (capture.design && capture.design !== 'none' && capture.design in DESIGN_DEFAULTS) {
      const design = capture.design as Exclude<DesignId, 'none'>
      setConfig((current) => ({
        ...current,
        coverage: 'whole',
        whole: {
          ...current.whole,
          paintMode: 'design',
          design,
          colors: { ...DESIGN_DEFAULTS[design] },
          finish: DESIGN_FINISH[design],
        },
      }))
    }
    setPanelOpen(capture.panel)
  }, [capture, screen])

  useEffect(() => {
    if (!capture || screen !== 'config' || !sceneReady) return
    delete document.documentElement.dataset.captureReady
    const timer = window.setTimeout(() => {
      document.documentElement.dataset.captureReady = '1'
    }, 2400)
    return () => window.clearTimeout(timer)
  }, [capture, screen, sceneReady, config])

  useEffect(() => {
    if (screen !== 'loading') return
    let cancelled = false
    const started = performance.now()
    const photos = ['/photos/m2.jpg', '/photos/c63.jpg', '/photos/urus.jpg']

    const run = async () => {
      setProgress(12)
      await Promise.all(photos.map(preloadImage))
      if (cancelled) return
      setProgress(34)
      await preloadModel(MODEL_URLS[model])
      if (cancelled) return
      setProgress(68)
      await Promise.all([
        document.fonts?.load('800 64px Montserrat', '95STE'),
        document.fonts?.load('800 64px "Noto Sans JP"', 'ドリフト'),
        document.fonts?.ready,
      ])
      if (cancelled) return
      setProgress(78)

      const tick = () => {
        if (cancelled) return
        const elapsed = performance.now() - started
        const minLoad = capture ? 200 : MIN_LOAD_MS
        const timeProgress = Math.min(96, 78 + (elapsed / minLoad) * 18)
        setProgress((current) => Math.max(current, timeProgress))
        if (elapsed < minLoad || (!sceneReady && elapsed < 8000)) {
          window.requestAnimationFrame(tick)
          return
        }
        setProgress(100)
        window.setTimeout(() => {
          if (!cancelled) setScreen('config')
        }, 180)
      }
      tick()
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [screen, model, sceneReady])

  const showStudio = screen === 'loading' || screen === 'config'

  const studio = useMemo(() => {
    if (!showStudio) return null
    return (
      <div className={screen === 'loading' ? 'studio-preload' : 'studio-live'}>
        <Configurator
          lang={lang}
          config={config}
          panelOpen={panelOpen}
          onPanel={setPanelOpen}
          onChange={setConfig}
          onPreset={(id) => {
            const preset = PRESETS.find((item) => item.id === id)
            if (!preset) return
            setConfig(preset.apply(model))
          }}
          onReset={() => setConfig(defaultConfig(model))}
          onChangeModel={() => setScreen('select')}
          onSceneReady={() => setSceneReady(true)}
        />
      </div>
    )
  }, [showStudio, screen, lang, config, panelOpen, model])

  return (
    <div className={`app-shell ${screen === 'config' ? 'is-config' : ''}`}>
      <Header
        lang={lang}
        onToggleLang={() => setLang((value) => (value === 'it' ? 'en' : 'it'))}
        onHome={() => setScreen('select')}
        changeLabel={screen === 'config' ? (lang === 'it' ? 'Cambia modello' : 'Change model') : undefined}
        onChangeModel={screen === 'config' ? () => setScreen('select') : undefined}
      />
      {screen === 'select' && <ModelSelect lang={lang} onPick={startLoad} />}
      {studio}
      {screen === 'loading' && <LoadingScreen lang={lang} model={model} progress={progress} />}
    </div>
  )
}
