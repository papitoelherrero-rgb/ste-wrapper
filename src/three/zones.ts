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
  hoodNy: number
  hoodLeadZ: number
  frontZ: number
  frontY: number
  rearZ: number
  rearY: number
  rearSlope: number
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
    hoodNy: 0.28,
    hoodLeadZ: 0.86,
    frontZ: 0.9,
    frontY: 0.52,
    rearZ: 0.078,
    rearY: 0.5,
    rearSlope: 0.2,
    trunkZ: 0.18,
    trunkAx: 0.62,
    trunkY0: 0.46,
    trunkY1: 0.84,
    quarterAx: 0.58,
    quarterZ0: 0.07,
    quarterZ1: 0.368,
    quarterY0: 0.2,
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
    hoodNy: 0.26,
    hoodLeadZ: 0.88,
    frontZ: 0.9,
    frontY: 0.5,
    rearZ: 0.074,
    rearY: 0.48,
    rearSlope: 0.14,
    trunkZ: 0.16,
    trunkAx: 0.6,
    trunkY0: 0.44,
    trunkY1: 0.84,
    quarterAx: 0.56,
    quarterZ0: 0.068,
    quarterZ1: 0.382,
    quarterY0: 0.22,
    quarterY1: 0.718,
  },
  urus: {
    mirrorAx: 0.792,
    mirrorY0: 0.688,
    mirrorY1: 0.816,
    mirrorZ0: 0.592,
    mirrorZ1: 0.652,
    roofY: 0.88,
    roofZ0: 0.12,
    roofZ1: 0.62,
    roofAx: 0.74,
    hoodZ: 0.698,
    hoodY: 0.448,
    hoodAx: 0.832,
    hoodNy: 0.16,
    hoodLeadZ: 0.845,
    frontZ: 0.9,
    frontY: 0.5,
    rearZ: 0.1,
    rearY: 0.4,
    rearSlope: 0.08,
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
  float hoodLead = smoothstep(uHoodLeadZ, uHoodLeadZ + 0.055, nz);
  float hoodMinY = mix(uHoodY, uHoodY - 0.035, hoodLead);
  float hoodMinNy = mix(uHoodNy, 0.04, hoodLead);
  if (nz > uHoodZ && ny > hoodMinY && ax < uHoodAx && (N.y > hoodMinNy || (hoodLead > 0.45 && N.z > 0.0 && N.y > -0.08))) {
    return 0;
  }
  if (nz > uFrontZ && ny < uFrontY) {
    return 5;
  }
  float rearCut = uRearZ + max(0.0, uRearY - ny) * uRearSlope;
  if (nz < rearCut && ny < uRearY) {
    return 6;
  }
  if (nz < uTrunkZ && ax < uTrunkAx && ny > uTrunkY0 && ny < uTrunkY1 && (N.z < -0.18 || ax < 0.42)) {
    return 4;
  }
  if (ax > uQuarterAx && nz > max(uQuarterZ0, rearCut) && nz < uQuarterZ1 && ny > uQuarterY0 && ny < uQuarterY1 && abs(N.x) > 0.28 && N.z > -0.55) {
    return 3;
  }
  return 1;
}
`
