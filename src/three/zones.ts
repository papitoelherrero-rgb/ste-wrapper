import type { ModelId, ZoneId } from '../types'

export const ZONE_IDS: ZoneId[] = [
  'hood',
  'body',
  'roof',
  'rearQuarter',
  'trunk',
  'frontBumper',
  'rearBumper',
  'mirrors',
  'wheels',
]

export const ZONE_INDEX: Record<ZoneId, number> = {
  hood: 0,
  body: 1,
  roof: 2,
  rearQuarter: 3,
  trunk: 4,
  frontBumper: 5,
  rearBumper: 6,
  mirrors: 7,
  wheels: 8,
}

export interface ZoneCuts {
  mirrorAx: number
  mirrorY0: number
  mirrorY1: number
  mirrorZ0: number
  mirrorZ1: number
  roofY: number
  roofZ0: number
  roofZ1: number
  roofAx: number
  hoodZ: number
  hoodY: number
  hoodAx: number
  frontZ: number
  frontY: number
  rearZ: number
  rearY: number
  trunkZ: number
  trunkAx: number
  trunkY0: number
  trunkY1: number
  quarterAx: number
  quarterZ0: number
  quarterZ1: number
  quarterY0: number
  quarterY1: number
}

export const ZONE_CUTS: Record<ModelId, ZoneCuts> = {
  m2: {
    mirrorAx: 0.93,
    mirrorY0: 0.66,
    mirrorY1: 0.77,
    mirrorZ0: 0.565,
    mirrorZ1: 0.615,
    roofY: 0.86,
    roofZ0: 0.2,
    roofZ1: 0.62,
    roofAx: 0.72,
    hoodZ: 0.68,
    hoodY: 0.5,
    hoodAx: 0.7,
    frontZ: 0.9,
    frontY: 0.52,
    rearZ: 0.09,
    rearY: 0.46,
    trunkZ: 0.18,
    trunkAx: 0.62,
    trunkY0: 0.46,
    trunkY1: 0.84,
    quarterAx: 0.58,
    quarterZ0: 0.08,
    quarterZ1: 0.405,
    quarterY0: 0.26,
    quarterY1: 0.8,
  },
  c63: {
    mirrorAx: 0.92,
    mirrorY0: 0.7,
    mirrorY1: 0.8,
    mirrorZ0: 0.575,
    mirrorZ1: 0.625,
    roofY: 0.86,
    roofZ0: 0.18,
    roofZ1: 0.66,
    roofAx: 0.7,
    hoodZ: 0.68,
    hoodY: 0.48,
    hoodAx: 0.78,
    frontZ: 0.9,
    frontY: 0.5,
    rearZ: 0.09,
    rearY: 0.44,
    trunkZ: 0.16,
    trunkAx: 0.6,
    trunkY0: 0.44,
    trunkY1: 0.84,
    quarterAx: 0.56,
    quarterZ0: 0.08,
    quarterZ1: 0.41,
    quarterY0: 0.24,
    quarterY1: 0.8,
  },
  urus: {
    mirrorAx: 0.93,
    mirrorY0: 0.58,
    mirrorY1: 0.82,
    mirrorZ0: 0.575,
    mirrorZ1: 0.655,
    roofY: 0.88,
    roofZ0: 0.12,
    roofZ1: 0.62,
    roofAx: 0.74,
    hoodZ: 0.72,
    hoodY: 0.5,
    hoodAx: 0.62,
    frontZ: 0.9,
    frontY: 0.5,
    rearZ: 0.1,
    rearY: 0.4,
    trunkZ: 0.145,
    trunkAx: 0.78,
    trunkY0: 0.34,
    trunkY1: 0.9,
    quarterAx: 0.66,
    quarterZ0: 0.08,
    quarterZ1: 0.238,
    quarterY0: 0.24,
    quarterY1: 0.82,
  },
}

export const ZONE_GLSL = /* glsl */ `
int steClassifyZone(vec3 worldPos, vec3 worldNrm) {
  vec3 span = max(uBoxMax - uBoxMin, vec3(0.0001));
  vec3 n = (worldPos - uBoxMin) / span;
  float ax = abs(worldPos.x) / max(uBoxMax.x, 0.0001);
  float ny = n.y;
  float nz = n.z;
  vec3 N = normalize(worldNrm);

  if (ax > uMirrorAx && ny > uMirrorY0 && ny < uMirrorY1 && nz > uMirrorZ0 && nz < uMirrorZ1) {
    return 7;
  }
  if (ny > uRoofY && nz > uRoofZ0 && nz < uRoofZ1 && ax < uRoofAx && N.y > 0.28) {
    return 2;
  }
  if (nz > uHoodZ && ny > uHoodY && ax < uHoodAx && N.y > 0.32) {
    return 0;
  }
  if (nz > uFrontZ && ny < uFrontY) {
    return 5;
  }
  if (nz < uRearZ && ny < uRearY) {
    return 6;
  }
  if (nz < uTrunkZ && ax < uTrunkAx && ny > uTrunkY0 && ny < uTrunkY1 && (N.z < -0.18 || ax < 0.42)) {
    return 4;
  }
  if (ax > uQuarterAx && nz > uQuarterZ0 && nz < uQuarterZ1 && ny > uQuarterY0 && ny < uQuarterY1 && abs(N.x) > 0.32 && N.z > -0.48) {
    return 3;
  }
  return 1;
}
`
