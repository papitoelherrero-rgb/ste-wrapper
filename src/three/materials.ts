import * as THREE from 'three'
import { CALIPER_COLORS, MODELS, RIM_COLORS, TINT_LOOK, filmById } from '../data'
import type { ConfigState, FinishId } from '../types'

let carbonTexture: THREE.CanvasTexture | null = null

export function getCarbonTexture(): THREE.CanvasTexture {
  if (carbonTexture) return carbonTexture
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#141416'
    ctx.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        const odd = ((x + y) / 8) % 2 === 0
        ctx.fillStyle = odd ? '#5c5c64' : '#1c1c20'
        ctx.fillRect(x, y, 8, 8)
        ctx.fillStyle = odd ? '#8d8d96' : '#2c2c32'
        ctx.fillRect(x + 1, y + 1, 2, 6)
        ctx.fillStyle = odd ? '#3a3a40' : '#101014'
        ctx.fillRect(x + 4, y + 1, 2, 6)
      }
    }
  }
  carbonTexture = new THREE.CanvasTexture(canvas)
  carbonTexture.wrapS = THREE.RepeatWrapping
  carbonTexture.wrapT = THREE.RepeatWrapping
  carbonTexture.repeat.set(18, 18)
  carbonTexture.colorSpace = THREE.SRGBColorSpace
  carbonTexture.anisotropy = 8
  carbonTexture.needsUpdate = true
  return carbonTexture
}

function finishParams(finish: FinishId, ceramic: boolean) {
  const glossBoost = ceramic ? 0.08 : 0
  switch (finish) {
    case 'matte':
      return { metalness: 0.12, roughness: 0.78, clearcoat: 0.04 + glossBoost, clearcoatRoughness: 0.7 }
    case 'satin':
      return { metalness: 0.38, roughness: 0.46, clearcoat: 0.28 + glossBoost, clearcoatRoughness: 0.42 }
    case 'metallic':
      return { metalness: 0.92, roughness: 0.22, clearcoat: 0.95, clearcoatRoughness: 0.08 }
    case 'chrome':
      return { metalness: 1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 }
    default:
      return { metalness: 0.62, roughness: 0.14, clearcoat: 1, clearcoatRoughness: ceramic ? 0.025 : 0.06 }
  }
}

export interface PaintUniforms {
  uCarbonRoof: { value: number }
  uFrontKit: { value: number }
  uRoofMinY: { value: number }
  uCabinMinZ: { value: number }
  uCabinMaxZ: { value: number }
  uFrontMinZ: { value: number }
  uCarbonMap: { value: THREE.Texture }
}

export function createPaintMaterial(): THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } } {
  const uniforms: PaintUniforms = {
    uCarbonRoof: { value: 0 },
    uFrontKit: { value: 0 },
    uRoofMinY: { value: 1.05 },
    uCabinMinZ: { value: -1.4 },
    uCabinMaxZ: { value: 0.7 },
    uFrontMinZ: { value: 1.35 },
    uCarbonMap: { value: getCarbonTexture() },
  }
  const material = new THREE.MeshPhysicalMaterial({
    color: '#c44a12',
    metalness: 0.62,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.15,
  }) as THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } }
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCarbonRoof = uniforms.uCarbonRoof
    shader.uniforms.uFrontKit = uniforms.uFrontKit
    shader.uniforms.uRoofMinY = uniforms.uRoofMinY
    shader.uniforms.uCabinMinZ = uniforms.uCabinMinZ
    shader.uniforms.uCabinMaxZ = uniforms.uCabinMaxZ
    shader.uniforms.uFrontMinZ = uniforms.uFrontMinZ
    shader.uniforms.uCarbonMap = uniforms.uCarbonMap
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vSteWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;
         uniform float uCarbonRoof;
         uniform float uFrontKit;
         uniform float uRoofMinY;
         uniform float uCabinMinZ;
         uniform float uCabinMaxZ;
         uniform float uFrontMinZ;
         uniform sampler2D uCarbonMap;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float roofMask = step(uRoofMinY, vSteWorldPos.y) * step(uCabinMinZ, vSteWorldPos.z) * step(vSteWorldPos.z, uCabinMaxZ);
         if (uCarbonRoof > 0.5 && roofMask > 0.5) {
           vec3 weave = texture2D(uCarbonMap, vSteWorldPos.xz * 1.8 + vSteWorldPos.xy * 0.35).rgb;
           diffuseColor.rgb = weave;
         }
         float frontMask = step(uFrontMinZ, vSteWorldPos.z);
         if (uFrontKit > 0.5 && frontMask > 0.5) {
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 0.97, 1.0), 0.18);
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float roofMaskR = step(uRoofMinY, vSteWorldPos.y) * step(uCabinMinZ, vSteWorldPos.z) * step(vSteWorldPos.z, uCabinMaxZ);
         if (uCarbonRoof > 0.5 && roofMaskR > 0.5) {
           roughnessFactor = 0.38;
         }
         float frontMaskR = step(uFrontMinZ, vSteWorldPos.z);
         if (uFrontKit > 0.5 && frontMaskR > 0.5) {
           roughnessFactor = min(roughnessFactor, 0.08);
         }`,
      )
  }
  material.customProgramCacheKey = () => 'ste-paint-v2'
  return material
}

export function applyPaintMaterial(material: THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } }, config: ConfigState) {
  const factory = MODELS[config.model].factory
  const film = filmById(config.film)
  const ceramic = config.ceramic || config.paintMode === 'ppf'
  let color = factory
  let finish: FinishId = 'gloss'

  if (config.paintMode === 'wrap') {
    color = film.color
    finish = config.finish
  } else if (config.paintMode === 'ppf') {
    if (config.ppf === 'fullSatin') {
      color = film.color
      finish = 'satin'
    } else {
      color = factory
      finish = 'gloss'
    }
  }

  const params = finishParams(finish, ceramic)
  material.color.set(color)
  material.metalness = params.metalness
  material.roughness = params.roughness
  material.clearcoat = Math.min(1, params.clearcoat + (config.paintMode === 'ppf' ? 0.12 : 0))
  material.clearcoatRoughness = params.clearcoatRoughness
  material.envMapIntensity = ceramic ? 1.55 : 1.12
  material.userData.uniforms.uCarbonRoof.value = config.carbonRoof ? 1 : 0
  material.userData.uniforms.uFrontKit.value = config.paintMode === 'ppf' && config.ppf === 'frontKit' ? 1 : 0
  material.needsUpdate = true
}

export function createGlassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#b7c9d4',
    metalness: 0.05,
    roughness: 0.04,
    transparent: true,
    opacity: 0.16,
    transmission: 0.9,
    thickness: 0.35,
    envMapIntensity: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
}

export function applyGlassMaterial(material: THREE.MeshPhysicalMaterial, config: ConfigState) {
  const look = TINT_LOOK[config.tint]
  material.color.set(look.color)
  material.opacity = look.opacity
  material.transmission = look.transmission
  material.roughness = config.tint === 'privacy' ? 0.12 : 0.04
  material.needsUpdate = true
}

export function createTrimMaterial(original: THREE.Material): THREE.MeshPhysicalMaterial {
  const src = original as THREE.MeshStandardMaterial
  const material = new THREE.MeshPhysicalMaterial({
    color: src.color ? src.color.clone() : new THREE.Color('#d7dbe1'),
    map: src.map ?? null,
    metalness: src.metalness ?? 0.85,
    roughness: src.roughness ?? 0.22,
    normalMap: src.normalMap ?? null,
    envMapIntensity: 1.2,
    clearcoat: 0.7,
  })
  material.userData.stockColor = material.color.clone()
  material.userData.stockMetalness = material.metalness
  material.userData.stockRoughness = material.roughness
  material.userData.stockMap = material.map
  return material
}

export function applyTrimMaterial(material: THREE.MeshPhysicalMaterial, dechrome: boolean) {
  if (dechrome) {
    material.color.set('#0b0b0d')
    material.map = null
    material.metalness = 0.78
    material.roughness = 0.18
    material.clearcoat = 0.9
  } else {
    material.color.copy(material.userData.stockColor as THREE.Color)
    material.map = (material.userData.stockMap as THREE.Texture | null) ?? null
    material.metalness = material.userData.stockMetalness as number
    material.roughness = material.userData.stockRoughness as number
    material.clearcoat = 0.7
  }
  material.needsUpdate = true
}

export function createRimMaterial(original: THREE.Material): THREE.MeshPhysicalMaterial {
  const src = original as THREE.MeshStandardMaterial
  const material = new THREE.MeshPhysicalMaterial({
    color: src.color ? src.color.clone() : new THREE.Color('#ffffff'),
    map: src.map ?? null,
    metalness: src.metalness ?? 0.7,
    roughness: src.roughness ?? 0.35,
    normalMap: src.normalMap ?? null,
    metalnessMap: src.metalnessMap ?? null,
    roughnessMap: src.roughnessMap ?? null,
  })
  const uniforms = {
    uRimTint: { value: 0 },
    uRimColor: { value: new THREE.Color('#111114') },
    uRimMetal: { value: 0.85 },
    uRimRough: { value: 0.22 },
  }
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimTint = uniforms.uRimTint
    shader.uniforms.uRimColor = uniforms.uRimColor
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uRimTint;
         uniform vec3 uRimColor;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (uRimTint > 0.5) {
           float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
           float sat = length(diffuseColor.rgb - vec3(lum));
           float rimMask = smoothstep(0.07, 0.16, lum) * (1.0 - smoothstep(0.42, 0.62, lum)) * (1.0 - smoothstep(0.18, 0.38, sat));
           diffuseColor.rgb = mix(diffuseColor.rgb, uRimColor * (0.35 + lum), rimMask);
         }`,
      )
  }
  material.customProgramCacheKey = () => 'ste-rim-v1'
  return material
}

export function applyRimMaterial(material: THREE.MeshPhysicalMaterial, config: ConfigState) {
  const uniforms = material.userData.uniforms as {
    uRimTint: { value: number }
    uRimColor: { value: THREE.Color }
  }
  if (config.rims === 'stock') {
    uniforms.uRimTint.value = 0
  } else {
    const rim = RIM_COLORS[config.rims]
    uniforms.uRimTint.value = 1
    uniforms.uRimColor.value.set(rim.color)
    material.metalness = rim.metalness
    material.roughness = rim.roughness
  }
  material.needsUpdate = true
}

export function createCaliperMaterial(original: THREE.Material): THREE.MeshPhysicalMaterial {
  const src = original as THREE.MeshStandardMaterial
  const material = new THREE.MeshPhysicalMaterial({
    color: src.color ? src.color.clone() : new THREE.Color('#222226'),
    map: src.map ?? null,
    metalness: src.metalness ?? 0.45,
    roughness: src.roughness ?? 0.32,
    transparent: src.transparent,
    opacity: src.opacity,
    alphaMap: src.alphaMap ?? null,
  })
  const uniforms = {
    uCaliperTint: { value: 0 },
    uCaliperColor: { value: new THREE.Color('#d3122a') },
  }
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCaliperTint = uniforms.uCaliperTint
    shader.uniforms.uCaliperColor = uniforms.uCaliperColor
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uCaliperTint;
         uniform vec3 uCaliperColor;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (uCaliperTint > 0.5) {
           float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
           float sat = length(diffuseColor.rgb - vec3(lum));
           float painted = smoothstep(0.08, 0.22, sat) + smoothstep(0.04, 0.12, lum) * (1.0 - smoothstep(0.45, 0.7, lum));
           painted = clamp(painted, 0.0, 1.0);
           diffuseColor.rgb = mix(diffuseColor.rgb, uCaliperColor, max(painted, 0.72));
         }`,
      )
  }
  material.customProgramCacheKey = () => 'ste-caliper-v1'
  return material
}

export function applyCaliperMaterial(material: THREE.MeshPhysicalMaterial, config: ConfigState) {
  const uniforms = material.userData.uniforms as {
    uCaliperTint: { value: number }
    uCaliperColor: { value: THREE.Color }
  }
  if (config.calipers === 'stock') {
    uniforms.uCaliperTint.value = 0
  } else {
    uniforms.uCaliperTint.value = 1
    uniforms.uCaliperColor.value.set(CALIPER_COLORS[config.calipers])
  }
  material.needsUpdate = true
}
