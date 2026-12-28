import { useState } from 'react'
import { t } from '../i18n'
import { StudioScene } from '../three/StudioScene'
import type { CameraView, ConfigState, Lang } from '../types'
import { SidePanel } from './SidePanel'

const VIEWS: CameraView[] = ['threeQuarter', 'front', 'side', 'rear', 'roof']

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
  const [view, setView] = useState<CameraView>('threeQuarter')
  const [viewNonce, setViewNonce] = useState(0)

  return (
    <section className="config-screen">
      <div className="viewport">
        <StudioScene config={config} view={view} viewNonce={viewNonce} onReady={onSceneReady} />
        <div className="view-pills">
          {VIEWS.map((id) => (
            <button
              key={id}
              type="button"
              className={view === id ? 'active' : ''}
              onClick={() => {
                setView(id)
                setViewNonce((value) => value + 1)
              }}
            >
              {copy.views[id]}
            </button>
          ))}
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
