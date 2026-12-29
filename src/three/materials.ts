import * as THREE from 'three'
import {
  CALIPER_COLORS,
  MODELS,
  RIM_COLORS,
  TINT_LOOK,
  filmById,
  surfaceForZone,
} from '../data'
import type { ConfigState, FinishId, SurfaceSpec, ZoneId } from '../types'
import { DESIGN_GLSL, DESIGN_INDEX, LIVERY_GLSL, LIVERY_UNIFORMS } from './designs'
import { ensureLiveries } from './liveryTextures'
import { ZONE_CUTS, ZONE_GLSL, ZONE_IDS, ZONE_INDEX, type ZoneCuts } from './zones'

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

export function finishParams(finish: FinishId, ceramic: boolean) {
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

export interface ZoneLook {
  color: THREE.Color
  metalness: number
  roughness: number
  clearcoat: number
  clearcoatRoughness: number
  design: number
  primary: THREE.Color
  secondary: THREE.Color
  accent: THREE.Color
  chameleon: number
}

export interface PaintUniforms {
  uBoxMin: { value: THREE.Vector3 }
  uBoxMax: { value: THREE.Vector3 }
  uLiveryMin: { value: THREE.Vector3 }
  uLiveryMax: { value: THREE.Vector3 }
  uCarbonRoof: { value: number }
  uCarbonMap: { value: THREE.Texture }
  uCeramic: { value: number }
  uHighlight: { value: number }
  uHighlightMask: { value: number }
  uForceZone: { value: number }
  uMirrorTrim: { value: number }
  uMirrorAx: { value: number }
  uMirrorY0: { value: number }
  uMirrorY1: { value: number }
  uMirrorZ0: { value: number }
  uMirrorZ1: { value: number }
  uRoofY: { value: number }
  uRoofZ0: { value: number }
  uRoofZ1: { value: number }
  uRoofAx: { value: number }
  uHoodZ: { value: number }
  uHoodY: { value: number }
  uHoodAx: { value: number }
  uHoodNy: { value: number }
  uHoodLeadZ: { value: number }
  uFrontZ: { value: number }
  uFrontY: { value: number }
  uRearZ: { value: number }
  uRearY: { value: number }
  uRearSlope: { value: number }
  uTrunkZ: { value: number }
  uTrunkAx: { value: number }
  uTrunkY0: { value: number }
  uTrunkY1: { value: number }
  uQuarterAx: { value: number }
  uQuarterZ0: { value: number }
  uQuarterZ1: { value: number }
  uQuarterY0: { value: number }
  uQuarterY1: { value: number }
  uZoneColor: { value: THREE.Color[] }
  uZoneMetal: { value: number[] }
  uZoneRough: { value: number[] }
  uZoneCoat: { value: number[] }
  uZoneCoatRough: { value: number[] }
  uZoneDesign: { value: number[] }
  uZonePrimary: { value: THREE.Color[] }
  uZoneSecondary: { value: THREE.Color[] }
  uZoneAccent: { value: THREE.Color[] }
  uZoneChameleon: { value: number[] }
  uLiverySide: { value: THREE.Texture }
  uLiveryTop: { value: THREE.Texture }
  uLiveryEnds: { value: THREE.Texture }
  uZoneLivery: { value: number[] }
}

function makeColorArray(): THREE.Color[] {
  return Array.from({ length: 9 }, () => new THREE.Color('#ffffff'))
}

function makeNumberArray(fill = 0): number[] {
  return Array.from({ length: 9 }, () => fill)
}

export function createPaintUniforms(): PaintUniforms {
  return {
    uBoxMin: { value: new THREE.Vector3(-1, 0, -2.3) },
    uBoxMax: { value: new THREE.Vector3(1, 1.4, 2.3) },
    uLiveryMin: { value: new THREE.Vector3(-0.95, 0.12, -2.2) },
    uLiveryMax: { value: new THREE.Vector3(0.95, 1.38, 2.2) },
    uCarbonRoof: { value: 0 },
    uCarbonMap: { value: getCarbonTexture() },
    uCeramic: { value: 0 },
    uHighlight: { value: 0 },
    uHighlightMask: { value: 0 },
    uForceZone: { value: -1 },
    uMirrorTrim: { value: 0 },
    uMirrorAx: { value: 0.88 },
    uMirrorY0: { value: 0.64 },
    uMirrorY1: { value: 0.78 },
    uMirrorZ0: { value: 0.55 },
    uMirrorZ1: { value: 0.63 },
    uRoofY: { value: 0.86 },
    uRoofZ0: { value: 0.2 },
    uRoofZ1: { value: 0.62 },
    uRoofAx: { value: 0.72 },
    uHoodZ: { value: 0.68 },
    uHoodY: { value: 0.5 },
    uHoodAx: { value: 0.7 },
    uHoodNy: { value: 0.28 },
    uHoodLeadZ: { value: 0.86 },
    uFrontZ: { value: 0.9 },
    uFrontY: { value: 0.52 },
    uRearZ: { value: 0.09 },
    uRearY: { value: 0.46 },
    uRearSlope: { value: 0.12 },
    uTrunkZ: { value: 0.2 },
    uTrunkAx: { value: 0.58 },
    uTrunkY0: { value: 0.48 },
    uTrunkY1: { value: 0.86 },
    uQuarterAx: { value: 0.58 },
    uQuarterZ0: { value: 0.08 },
    uQuarterZ1: { value: 0.36 },
    uQuarterY0: { value: 0.26 },
    uQuarterY1: { value: 0.84 },
    uZoneColor: { value: makeColorArray() },
    uZoneMetal: { value: makeNumberArray(0.62) },
    uZoneRough: { value: makeNumberArray(0.16) },
    uZoneCoat: { value: makeNumberArray(1) },
    uZoneCoatRough: { value: makeNumberArray(0.06) },
    uZoneDesign: { value: makeNumberArray(0) },
    uZonePrimary: { value: makeColorArray() },
    uZoneSecondary: { value: makeColorArray() },
    uZoneAccent: { value: makeColorArray() },
    uZoneChameleon: { value: makeNumberArray(0) },
    uLiverySide: { value: ensureLiveries(defaultLiveryConfig()).textures.side },
    uLiveryTop: { value: ensureLiveries(defaultLiveryConfig()).textures.top },
    uLiveryEnds: { value: ensureLiveries(defaultLiveryConfig()).textures.ends },
    uZoneLivery: { value: makeNumberArray(-1) },
  }
}

function defaultLiveryConfig(): ConfigState {
  return {
    model: 'm2',
    coverage: 'whole',
    selectedZones: ['hood'],
    whole: {
      paintMode: 'factory',
      film: 'rossoCorsa',
      finish: 'gloss',
      ppf: 'gloss',
      design: 'none',
      colors: { primary: '#111114', secondary: '#c8102e', accent: '#e7eef2' },
    },
    zones: {} as ConfigState['zones'],
    ppfPackage: 'fullGloss',
    carbonRoof: false,
    tint: 'clear',
    dechrome: false,
    ceramic: false,
    rims: 'stock',
    calipers: 'stock',
  }
}

function bindPaintShader(material: THREE.MeshPhysicalMaterial, uniforms: PaintUniforms, cacheKey: string) {
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;
         varying vec3 vSteWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vSteWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vSteWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;
         varying vec3 vSteWorldNormal;
         uniform vec3 uBoxMin;
         uniform vec3 uBoxMax;
         uniform vec3 uLiveryMin;
         uniform vec3 uLiveryMax;
         uniform float uCarbonRoof;
         uniform sampler2D uCarbonMap;
         uniform float uCeramic;
         uniform float uHighlight;
         uniform float uHighlightMask;
         uniform float uForceZone;
         uniform float uMirrorTrim;
         uniform float uMirrorAx;
         uniform float uMirrorY0;
         uniform float uMirrorY1;
         uniform float uMirrorZ0;
         uniform float uMirrorZ1;
         uniform float uRoofY;
         uniform float uRoofZ0;
         uniform float uRoofZ1;
         uniform float uRoofAx;
         uniform float uHoodZ;
         uniform float uHoodY;
         uniform float uHoodAx;
         uniform float uHoodNy;
         uniform float uHoodLeadZ;
         uniform float uFrontZ;
         uniform float uFrontY;
         uniform float uRearZ;
         uniform float uRearY;
         uniform float uRearSlope;
         uniform float uTrunkZ;
         uniform float uTrunkAx;
         uniform float uTrunkY0;
         uniform float uTrunkY1;
         uniform float uQuarterAx;
         uniform float uQuarterZ0;
         uniform float uQuarterZ1;
         uniform float uQuarterY0;
         uniform float uQuarterY1;
         uniform vec3 uZoneColor[9];
         uniform float uZoneMetal[9];
         uniform float uZoneRough[9];
         uniform float uZoneCoat[9];
         uniform float uZoneCoatRough[9];
         uniform float uZoneDesign[9];
         uniform vec3 uZonePrimary[9];
         uniform vec3 uZoneSecondary[9];
         uniform vec3 uZoneAccent[9];
         uniform float uZoneChameleon[9];
         ${LIVERY_UNIFORMS}
         uniform float uZoneLivery[9];
         ${ZONE_GLSL}
         ${DESIGN_GLSL}
         ${LIVERY_GLSL}
         int steZoneId() {
           if (uForceZone >= 0.0) return int(uForceZone + 0.5);
           return steClassifyZone(vSteWorldPos, vSteWorldNormal);
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         int steZ = steZoneId();
         vec3 steCol = uZoneColor[steZ];
         if (uZoneLivery[steZ] >= 0.0) {
           if (normalize(vSteWorldNormal).y < -0.35) {
             steCol = uZonePrimary[steZ];
           } else {
             vec4 steLiv = steLiverySampleZone(uZoneLivery[steZ], vSteWorldPos, vSteWorldNormal, steZ);
             steCol = steToLinear(steLiv.rgb);
           }
         } else if (uZoneDesign[steZ] > 0.5) {
           steCol = steApplyDesign(int(uZoneDesign[steZ] + 0.5), vSteWorldPos, vSteWorldNormal, uZonePrimary[steZ], uZoneSecondary[steZ], uZoneAccent[steZ]);
         }
         if (uZoneChameleon[steZ] > 0.5) {
           float fres = pow(1.0 - abs(dot(normalize(vSteWorldNormal), normalize(cameraPosition - vSteWorldPos))), 1.6);
           steCol = mix(steCol, uZoneAccent[steZ], fres);
         }
         diffuseColor.rgb = steCol;
         if (uMirrorTrim > 0.5 && steZ != 7) {
           diffuseColor.rgb = uMirrorTrim > 1.5 ? vec3(0.035) : vec3(0.78, 0.80, 0.83);
         }
         if (uCarbonRoof > 0.5 && steZ == 2) {
           vec3 weave = texture2D(uCarbonMap, vSteWorldPos.xz * 1.8 + vSteWorldPos.xy * 0.35).rgb;
           diffuseColor.rgb = weave;
         }
         if (uHighlight > 0.5) {
           int bit = int(pow(2.0, float(steZ)) + 0.5);
           float selected = mod(floor(uHighlightMask / float(bit)), 2.0);
           float rim = pow(1.0 - abs(dot(normalize(vSteWorldNormal), normalize(cameraPosition - vSteWorldPos))), 2.4);
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0, 0.85, 0.92), selected * rim * 0.28);
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         int steZr = steZoneId();
         roughnessFactor = uZoneRough[steZr];
         if (uZoneLivery[steZr] >= 0.0 && normalize(vSteWorldNormal).y >= -0.35) {
           float steTag = steLiverySampleZone(uZoneLivery[steZr], vSteWorldPos, vSteWorldNormal, steZr).a;
           roughnessFactor = mix(0.48, 0.13, smoothstep(0.2, 0.58, steTag));
           roughnessFactor = mix(roughnessFactor, 0.07, smoothstep(0.78, 0.96, steTag));
         }
         if (uCarbonRoof > 0.5 && steZr == 2) roughnessFactor = 0.38;
         if (uMirrorTrim > 0.5 && steZr != 7) roughnessFactor = uMirrorTrim > 1.5 ? 0.28 : 0.18;`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = uZoneMetal[steZoneId()];
         if (uZoneLivery[steZoneId()] >= 0.0 && normalize(vSteWorldNormal).y >= -0.35) {
           float steTagM = steLiverySampleZone(uZoneLivery[steZoneId()], vSteWorldPos, vSteWorldNormal, steZoneId()).a;
           metalnessFactor = mix(0.34, 0.74, smoothstep(0.2, 0.58, steTagM));
           metalnessFactor = mix(metalnessFactor, 0.96, smoothstep(0.72, 0.94, steTagM));
         }
         if (uMirrorTrim > 0.5 && steZoneId() != 7) metalnessFactor = uMirrorTrim > 1.5 ? 0.72 : 0.96;`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
         int steZc = steZoneId();
         material.clearcoat = uZoneCoat[steZc];
         material.clearcoatRoughness = max(uZoneCoatRough[steZc], 0.045);
         if (uZoneLivery[steZc] >= 0.0 && normalize(vSteWorldNormal).y >= -0.35) {
           float steTagC = steLiverySampleZone(uZoneLivery[steZc], vSteWorldPos, vSteWorldNormal, steZc).a;
           material.clearcoat = mix(0.38, 1.0, smoothstep(0.2, 0.62, steTagC));
           material.clearcoatRoughness = mix(0.4, 0.045, smoothstep(0.2, 0.7, steTagC));
         }
         if (uCeramic > 0.5) {
           material.clearcoat = min(1.0, material.clearcoat + 0.08);
         }`,
      )
  }
  material.customProgramCacheKey = () => cacheKey
}

export function createForcedPaintMaterial(zone: number): THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } } {
  const material = createPaintMaterial()
  material.userData.uniforms.uForceZone.value = zone
  material.customProgramCacheKey = () => `ste-paint-zones-v25-force-${zone}`
  return material
}

export function highlightMask(zones: ZoneId[]): number {
  return zones.reduce((mask, zone) => mask | (1 << ZONE_INDEX[zone]), 0)
}

export function createPaintMaterial(): THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } } {
  const uniforms = createPaintUniforms()
  const material = new THREE.MeshPhysicalMaterial({
    color: '#c44a12',
    metalness: 0.62,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.15,
  }) as THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } }
  bindPaintShader(material, uniforms, 'ste-paint-zones-v25')
  return material
}

export function createMirrorTrimMaterial(
  original: THREE.Material,
  uniforms: PaintUniforms,
): THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } } {
  const material = createTrimMaterial(original) as THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } }
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;
         varying vec3 vSteWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vSteWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vSteWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;
         varying vec3 vSteWorldNormal;
         uniform vec3 uBoxMin;
         uniform vec3 uBoxMax;
         uniform vec3 uLiveryMin;
         uniform vec3 uLiveryMax;
         uniform float uMirrorAx;
         uniform float uMirrorY0;
         uniform float uMirrorY1;
         uniform float uMirrorZ0;
         uniform float uMirrorZ1;
         uniform float uRoofY;
         uniform float uRoofZ0;
         uniform float uRoofZ1;
         uniform float uRoofAx;
         uniform float uHoodZ;
         uniform float uHoodY;
         uniform float uHoodAx;
         uniform float uHoodNy;
         uniform float uHoodLeadZ;
         uniform float uFrontZ;
         uniform float uFrontY;
         uniform float uRearZ;
         uniform float uRearY;
         uniform float uRearSlope;
         uniform float uTrunkZ;
         uniform float uTrunkAx;
         uniform float uTrunkY0;
         uniform float uTrunkY1;
         uniform float uQuarterAx;
         uniform float uQuarterZ0;
         uniform float uQuarterZ1;
         uniform float uQuarterY0;
         uniform float uQuarterY1;
         uniform vec3 uZoneColor[9];
         uniform float uZoneMetal[9];
         uniform float uZoneRough[9];
         uniform float uZoneDesign[9];
         uniform vec3 uZonePrimary[9];
         uniform vec3 uZoneSecondary[9];
         uniform vec3 uZoneAccent[9];
         ${LIVERY_UNIFORMS}
         uniform float uZoneLivery[9];
         ${ZONE_GLSL}
         ${DESIGN_GLSL}
         ${LIVERY_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (steClassifyZone(vSteWorldPos, vSteWorldNormal) == 7) {
           vec3 steCol = uZoneColor[7];
           if (uZoneLivery[7] >= 0.0) {
             vec4 steLiv = steLiverySampleZone(uZoneLivery[7], vSteWorldPos, vSteWorldNormal, 7);
             steCol = steToLinear(steLiv.rgb);
           } else if (uZoneDesign[7] > 0.5) {
             steCol = steApplyDesign(int(uZoneDesign[7] + 0.5), vSteWorldPos, vSteWorldNormal, uZonePrimary[7], uZoneSecondary[7], uZoneAccent[7]);
           }
           diffuseColor.rgb = steCol;
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         if (steClassifyZone(vSteWorldPos, vSteWorldNormal) == 7) roughnessFactor = uZoneRough[7];`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         if (steClassifyZone(vSteWorldPos, vSteWorldNormal) == 7) metalnessFactor = uZoneMetal[7];`,
      )
  }
  material.customProgramCacheKey = () => 'ste-mirror-trim-v14'
  return material
}

export function applyZoneCuts(uniforms: PaintUniforms, cuts: ZoneCuts) {
  uniforms.uMirrorAx.value = cuts.mirrorAx
  uniforms.uMirrorY0.value = cuts.mirrorY0
  uniforms.uMirrorY1.value = cuts.mirrorY1
  uniforms.uMirrorZ0.value = cuts.mirrorZ0
  uniforms.uMirrorZ1.value = cuts.mirrorZ1
  uniforms.uRoofY.value = cuts.roofY
  uniforms.uRoofZ0.value = cuts.roofZ0
  uniforms.uRoofZ1.value = cuts.roofZ1
  uniforms.uRoofAx.value = cuts.roofAx
  uniforms.uHoodZ.value = cuts.hoodZ
  uniforms.uHoodY.value = cuts.hoodY
  uniforms.uHoodAx.value = cuts.hoodAx
  uniforms.uHoodNy.value = cuts.hoodNy
  uniforms.uHoodLeadZ.value = cuts.hoodLeadZ
  uniforms.uFrontZ.value = cuts.frontZ
  uniforms.uFrontY.value = cuts.frontY
  uniforms.uRearZ.value = cuts.rearZ
  uniforms.uRearY.value = cuts.rearY
  uniforms.uRearSlope.value = cuts.rearSlope
  uniforms.uTrunkZ.value = cuts.trunkZ
  uniforms.uTrunkAx.value = cuts.trunkAx
  uniforms.uTrunkY0.value = cuts.trunkY0
  uniforms.uTrunkY1.value = cuts.trunkY1
  uniforms.uQuarterAx.value = cuts.quarterAx
  uniforms.uQuarterZ0.value = cuts.quarterZ0
  uniforms.uQuarterZ1.value = cuts.quarterZ1
  uniforms.uQuarterY0.value = cuts.quarterY0
  uniforms.uQuarterY1.value = cuts.quarterY1
}

function lookFromSurface(config: ConfigState, surface: SurfaceSpec, factory: string): ZoneLook {
  const ceramic = config.ceramic || surface.paintMode === 'ppf'
  let color = factory
  let finish: FinishId = 'gloss'
  let chameleon = 0
  const film = filmById(surface.film)

  if (surface.paintMode === 'wrap') {
    color = film.color
    finish = surface.finish
    chameleon = film.chameleon ? 1 : 0
  } else if (surface.paintMode === 'ppf') {
    color = surface.ppf === 'satin' ? film.color : factory
    finish = surface.ppf === 'satin' ? 'satin' : 'gloss'
  } else if (surface.paintMode === 'design') {
    color = surface.colors.primary
    finish = surface.finish
  }

  const params = finishParams(finish, ceramic)
  return {
    color: new THREE.Color(color),
    metalness: params.metalness,
    roughness: params.roughness,
    clearcoat: Math.min(1, params.clearcoat + (surface.paintMode === 'ppf' ? 0.12 : 0)),
    clearcoatRoughness: params.clearcoatRoughness,
    design: surface.paintMode === 'design' ? DESIGN_INDEX[surface.design] ?? 0 : 0,
    primary: new THREE.Color(surface.colors.primary),
    secondary: new THREE.Color(surface.colors.secondary),
    accent: new THREE.Color(film.chameleon ? film.contrast : surface.colors.accent),
    chameleon,
  }
}

export function applyPaintMaterial(
  material: THREE.MeshPhysicalMaterial & { userData: { uniforms: PaintUniforms } },
  config: ConfigState,
  box: THREE.Box3,
  liveryBox: THREE.Box3 = box,
) {
  const uniforms = material.userData.uniforms
  const factory = MODELS[config.model].factory
  uniforms.uBoxMin.value.copy(box.min)
  uniforms.uBoxMax.value.copy(box.max)
  uniforms.uLiveryMin.value.copy(liveryBox.min)
  uniforms.uLiveryMax.value.copy(liveryBox.max)
  applyZoneCuts(uniforms, ZONE_CUTS[config.model])
  uniforms.uCarbonRoof.value = config.carbonRoof ? 1 : 0
  uniforms.uCeramic.value = config.ceramic ? 1 : 0
  uniforms.uHighlight.value = config.coverage === 'zones' ? 1 : 0
  uniforms.uHighlightMask.value = highlightMask(config.selectedZones)
  uniforms.uForceZone.value = -1

  const liveries = ensureLiveries(config, liveryBox)
  uniforms.uLiverySide.value = liveries.textures.side
  uniforms.uLiveryTop.value = liveries.textures.top
  uniforms.uLiveryEnds.value = liveries.textures.ends

  for (const zone of ZONE_IDS) {
    const index = ZONE_INDEX[zone]
    const surface = surfaceForZone(config, zone)
    const look = lookFromSurface(config, surface, factory)
    uniforms.uZoneColor.value[index].copy(look.color)
    uniforms.uZoneMetal.value[index] = look.metalness
    uniforms.uZoneRough.value[index] = look.roughness
    uniforms.uZoneCoat.value[index] = look.clearcoat
    uniforms.uZoneCoatRough.value[index] = look.clearcoatRoughness
    uniforms.uZoneDesign.value[index] = look.design
    uniforms.uZonePrimary.value[index].copy(look.primary)
    uniforms.uZoneSecondary.value[index].copy(look.secondary)
    uniforms.uZoneAccent.value[index].copy(look.accent)
    uniforms.uZoneChameleon.value[index] = look.chameleon
    uniforms.uZoneLivery.value[index] = liveries.slotFor(surface)
  }

  const wholeLook = lookFromSurface(config, config.coverage === 'whole' ? config.whole : config.zones.body, factory)
  material.color.copy(wholeLook.color)
  material.metalness = wholeLook.metalness
  material.roughness = wholeLook.roughness
  material.clearcoat = wholeLook.clearcoat
  material.clearcoatRoughness = wholeLook.clearcoatRoughness
  material.envMapIntensity = config.ceramic || config.whole.paintMode === 'ppf' ? 1.55 : 1.12
  material.needsUpdate = true
}

export function createGlassMaterial(): THREE.MeshPhysicalMaterial {
  const capture = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('capture') === '1'
  return new THREE.MeshPhysicalMaterial({
    color: capture ? '#1b2830' : '#b7c9d4',
    metalness: 0.05,
    roughness: 0.04,
    transparent: true,
    opacity: capture ? 0.78 : 0.16,
    transmission: capture ? 0 : 0.9,
    thickness: capture ? 0 : 0.35,
    envMapIntensity: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
}

export function applyGlassMaterial(material: THREE.MeshPhysicalMaterial, config: ConfigState) {
  const look = TINT_LOOK[config.tint]
  const capture = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('capture') === '1'
  material.color.set(capture ? '#1b2830' : look.color)
  material.opacity = capture ? 0.78 : look.opacity
  material.transmission = capture ? 0 : look.transmission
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
  const capture = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('capture') === '1'
  const material = new THREE.MeshPhysicalMaterial({
    color: src.color ? src.color.clone() : new THREE.Color(capture ? '#8d9298' : '#ffffff'),
    map: src.map ?? null,
    metalness: capture ? 0.42 : (src.metalness ?? 0.7),
    roughness: capture ? 0.48 : (src.roughness ?? 0.35),
    normalMap: src.normalMap ?? null,
    metalnessMap: capture ? null : (src.metalnessMap ?? null),
    roughnessMap: src.roughnessMap ?? null,
  })
  const uniforms = {
    uRimTint: { value: 0 },
    uRimColor: { value: new THREE.Color('#111114') },
    uWheelWrap: { value: 0 },
    uWheelColor: { value: new THREE.Color('#111114') },
    uWheelDesign: { value: 0 },
    uWheelPrimary: { value: new THREE.Color('#111114') },
    uWheelSecondary: { value: new THREE.Color('#ffffff') },
    uWheelAccent: { value: new THREE.Color('#e11d2e') },
    uBoxMin: { value: new THREE.Vector3(-1, 0, -2) },
    uBoxMax: { value: new THREE.Vector3(1, 1.4, 2) },
    uLiveryMin: { value: new THREE.Vector3(-0.95, 0.12, -2.2) },
    uLiveryMax: { value: new THREE.Vector3(0.95, 1.38, 2.2) },
    uLiverySide: { value: ensureLiveries(defaultLiveryConfig()).textures.side },
    uLiveryTop: { value: ensureLiveries(defaultLiveryConfig()).textures.top },
    uLiveryEnds: { value: ensureLiveries(defaultLiveryConfig()).textures.ends },
    uWheelLivery: { value: -1 },
  }
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;
         varying vec3 vSteWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vSteWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vSteWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSteWorldPos;
         varying vec3 vSteWorldNormal;
         uniform float uRimTint;
         uniform vec3 uRimColor;
         uniform float uWheelWrap;
         uniform vec3 uWheelColor;
         uniform float uWheelDesign;
         uniform vec3 uWheelPrimary;
         uniform vec3 uWheelSecondary;
         uniform vec3 uWheelAccent;
         uniform vec3 uBoxMin;
         uniform vec3 uBoxMax;
         uniform vec3 uLiveryMin;
         uniform vec3 uLiveryMax;
         ${LIVERY_UNIFORMS}
         uniform float uWheelLivery;
         ${DESIGN_GLSL}
         ${LIVERY_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (uWheelWrap > 0.5) {
           vec3 wheelCol = uWheelColor;
           if (uWheelLivery >= 0.0) {
             vec4 steLiv = steLiverySample(uWheelLivery, vSteWorldPos, vSteWorldNormal);
             wheelCol = steToLinear(steLiv.rgb);
           } else if (uWheelDesign > 0.5) {
             wheelCol = steApplyDesign(int(uWheelDesign + 0.5), vSteWorldPos, vSteWorldNormal, uWheelPrimary, uWheelSecondary, uWheelAccent);
           }
           diffuseColor.rgb = wheelCol;
         } else if (uRimTint > 0.5) {
           float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
           float sat = length(diffuseColor.rgb - vec3(lum));
           float rimMask = smoothstep(0.07, 0.16, lum) * (1.0 - smoothstep(0.42, 0.62, lum)) * (1.0 - smoothstep(0.18, 0.38, sat));
           diffuseColor.rgb = mix(diffuseColor.rgb, uRimColor * (0.35 + lum), rimMask);
         }`,
      )
  }
  material.customProgramCacheKey = () => 'ste-rim-zones-v7'
  return material
}

export function applyRimMaterial(material: THREE.MeshPhysicalMaterial, config: ConfigState, box: THREE.Box3) {
  const uniforms = material.userData.uniforms as {
    uRimTint: { value: number }
    uRimColor: { value: THREE.Color }
    uWheelWrap: { value: number }
    uWheelColor: { value: THREE.Color }
    uWheelDesign: { value: number }
    uWheelPrimary: { value: THREE.Color }
    uWheelSecondary: { value: THREE.Color }
    uWheelAccent: { value: THREE.Color }
    uBoxMin: { value: THREE.Vector3 }
    uBoxMax: { value: THREE.Vector3 }
    uLiveryMin: { value: THREE.Vector3 }
    uLiveryMax: { value: THREE.Vector3 }
    uLiverySide: { value: THREE.Texture }
    uLiveryTop: { value: THREE.Texture }
    uLiveryEnds: { value: THREE.Texture }
    uWheelLivery: { value: number }
  }
  uniforms.uBoxMin.value.copy(box.min)
  uniforms.uBoxMax.value.copy(box.max)
  uniforms.uLiveryMin.value.copy(box.min)
  uniforms.uLiveryMax.value.copy(box.max)
  const liveries = ensureLiveries(config, box)
  uniforms.uLiverySide.value = liveries.textures.side
  uniforms.uLiveryTop.value = liveries.textures.top
  uniforms.uLiveryEnds.value = liveries.textures.ends
  const wheels = surfaceForZone(config, 'wheels')
  uniforms.uWheelLivery.value = liveries.slotFor(wheels)
  const wrapped = wheels.paintMode === 'wrap' || wheels.paintMode === 'design' || wheels.paintMode === 'ppf'
  if (wrapped) {
    const look = lookFromSurface(config, wheels, MODELS[config.model].factory)
    uniforms.uWheelWrap.value = 1
    uniforms.uRimTint.value = 0
    uniforms.uWheelColor.value.copy(look.color)
    uniforms.uWheelDesign.value = look.design
    uniforms.uWheelPrimary.value.copy(look.primary)
    uniforms.uWheelSecondary.value.copy(look.secondary)
    uniforms.uWheelAccent.value.copy(look.accent)
    material.metalness = look.metalness
    material.roughness = look.roughness
  } else if (config.rims === 'stock') {
    uniforms.uWheelWrap.value = 0
    uniforms.uRimTint.value = 0
    const capture = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('capture') === '1'
    if (capture) {
      material.metalness = 0.38
      material.roughness = 0.5
      material.envMapIntensity = 0.35
    }
  } else {
    const rim = RIM_COLORS[config.rims]
    uniforms.uWheelWrap.value = 0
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
