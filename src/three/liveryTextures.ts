import * as THREE from 'three'
import type { ConfigState, DesignColors, ModelId, SurfaceSpec } from '../types'
import { MODELS, surfaceForZone } from '../data'
import { ZONE_IDS } from './zones'
import { isLiveryDesign, LIVERY_SIZE, renderLiveryProjection, type LiveryAspect, type LiveryId } from './liveryArt'

const MAX_LAYERS = 4

interface LiveryBuffers {
  side: Uint8Array
  top: Uint8Array
  ends: Uint8Array
}

export interface LiveryTextures {
  side: THREE.DataArrayTexture
  top: THREE.DataArrayTexture
  ends: THREE.DataArrayTexture
}

const bufferCache = new Map<string, LiveryBuffers>()

let placeholder: LiveryTextures | null = null
let gpu: { key: string; textures: LiveryTextures } | null = null

function aspectFor(model: ModelId, box?: THREE.Box3): LiveryAspect {
  if (box && !box.isEmpty()) {
    const size = box.getSize(new THREE.Vector3())
    return {
      side: size.z / Math.max(size.y, 0.0001),
      top: size.z / Math.max(size.x, 0.0001),
      ends: size.x / Math.max(size.y, 0.0001),
    }
  }
  const spec = MODELS[model]
  return {
    side: spec.length / spec.height,
    top: spec.length / spec.width,
    ends: spec.width / spec.height,
  }
}

function aspectKey(aspect: LiveryAspect): string {
  return `${aspect.side.toFixed(3)}:${aspect.top.toFixed(3)}:${aspect.ends.toFixed(3)}`
}

function colorKey(design: LiveryId, colors: DesignColors, model: ModelId, aspect: LiveryAspect): string {
  return `${model}|${design}|${colors.primary}|${colors.secondary}|${colors.accent}|${aspectKey(aspect)}`
}

function makeArray(data: Uint8Array, depth: number): THREE.DataArrayTexture {
  const texture = new THREE.DataArrayTexture(data, LIVERY_SIZE, LIVERY_SIZE, depth)
  texture.format = THREE.RGBAFormat
  texture.type = THREE.UnsignedByteType
  texture.colorSpace = THREE.NoColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.wrapR = THREE.ClampToEdgeWrapping
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

function getPlaceholder(): LiveryTextures {
  if (placeholder) return placeholder
  const data = new Uint8Array(4)
  data.set([180, 184, 190, 160])
  const make = () => {
    const texture = new THREE.DataArrayTexture(data.slice(), 1, 1, 1)
    texture.format = THREE.RGBAFormat
    texture.type = THREE.UnsignedByteType
    texture.colorSpace = THREE.NoColorSpace
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearFilter
    texture.generateMipmaps = false
    texture.needsUpdate = true
    return texture
  }
  placeholder = { side: make(), top: make(), ends: make() }
  return placeholder
}

function buffersFor(design: LiveryId, colors: DesignColors, model: ModelId, aspect: LiveryAspect): LiveryBuffers {
  const key = colorKey(design, colors, model, aspect)
  const hit = bufferCache.get(key)
  if (hit) return hit
  const value = {
    side: renderLiveryProjection(design, 'side', colors, LIVERY_SIZE, aspect),
    top: renderLiveryProjection(design, 'top', colors, LIVERY_SIZE, aspect),
    ends: renderLiveryProjection(design, 'ends', colors, LIVERY_SIZE, aspect),
  }
  bufferCache.set(key, value)
  return value
}

function disposeGpu() {
  if (!gpu) return
  gpu.textures.side.dispose()
  gpu.textures.top.dispose()
  gpu.textures.ends.dispose()
  gpu = null
}

export function ensureLiveries(config: ConfigState, box?: THREE.Box3): {
  textures: LiveryTextures
  slotFor: (surface: SurfaceSpec) => number
} {
  const aspect = aspectFor(config.model, box)
  const unique: { key: string; design: LiveryId; colors: DesignColors }[] = []
  const slotOf = new Map<string, number>()

  const consider = (surface: SurfaceSpec) => {
    if (surface.paintMode !== 'design' || !isLiveryDesign(surface.design)) return
    const key = colorKey(surface.design, surface.colors, config.model, aspect)
    if (slotOf.has(key) || unique.length >= MAX_LAYERS) return
    slotOf.set(key, unique.length)
    unique.push({ key, design: surface.design, colors: surface.colors })
  }

  if (config.coverage === 'whole') consider(config.whole)
  else {
    for (const zone of ZONE_IDS) consider(config.zones[zone])
  }

  const slotFor = (surface: SurfaceSpec) => {
    if (surface.paintMode !== 'design' || !isLiveryDesign(surface.design)) return -1
    return slotOf.get(colorKey(surface.design, surface.colors, config.model, aspect)) ?? -1
  }

  if (unique.length === 0) {
    disposeGpu()
    return { textures: getPlaceholder(), slotFor }
  }

  const gpuKey = unique.map((item) => item.key).join('||')
  if (!gpu || gpu.key !== gpuKey) {
    const depth = unique.length
    const bytes = LIVERY_SIZE * LIVERY_SIZE * 4 * depth
    const side = new Uint8Array(bytes)
    const top = new Uint8Array(bytes)
    const ends = new Uint8Array(bytes)
    unique.forEach((item, layer) => {
      const buf = buffersFor(item.design, item.colors, config.model, aspect)
      const offset = layer * LIVERY_SIZE * LIVERY_SIZE * 4
      side.set(buf.side, offset)
      top.set(buf.top, offset)
      ends.set(buf.ends, offset)
    })
    disposeGpu()
    gpu = {
      key: gpuKey,
      textures: {
        side: makeArray(side, depth),
        top: makeArray(top, depth),
        ends: makeArray(ends, depth),
      },
    }
  }

  return { textures: gpu.textures, slotFor }
}

export function liverySlotForZone(config: ConfigState, zoneIndex: number, slotFor: (surface: SurfaceSpec) => number): number {
  const zone = ZONE_IDS[zoneIndex]
  if (!zone) return -1
  return slotFor(surfaceForZone(config, zone))
}
