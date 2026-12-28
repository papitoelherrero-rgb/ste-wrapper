import { useEffect, useMemo, useState } from 'react'
import { Configurator } from './components/Configurator'
import { Header } from './components/Header'
import { LoadingScreen } from './components/LoadingScreen'
import { ModelSelect } from './components/ModelSelect'
import { MODEL_URLS, PRESETS, defaultConfig } from './data'
import type { ConfigState, Lang, ModelId, Screen } from './types'
import './index.css'

const MIN_LOAD_MS = 1800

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

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const startLoad = (next: ModelId) => {
    setModel(next)
    setConfig(defaultConfig(next))
    setProgress(4)
    setSceneReady(false)
    setScreen('loading')
    setPanelOpen(window.innerWidth > 900)
  }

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
        const timeProgress = Math.min(96, 78 + (elapsed / MIN_LOAD_MS) * 18)
        setProgress((current) => Math.max(current, timeProgress))
        if (elapsed < MIN_LOAD_MS || (!sceneReady && elapsed < 8000)) {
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
