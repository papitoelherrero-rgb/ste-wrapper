export const DESIGN_INDEX: Record<string, number> = {
  none: 0,
  amgF1: 1,
  pandemGeo: 2,
  tiffanyDrift: 3,
  saetta95: 4,
  splitHalf: 5,
  starlight: 6,
}

export const LIVERY_UNIFORMS = /* glsl */ `
uniform sampler2DArray uLiverySide;
uniform sampler2DArray uLiveryTop;
uniform sampler2DArray uLiveryEnds;
`

export const LIVERY_GLSL = /* glsl */ `
vec3 steToLinear(vec3 c) {
  return mix(
    pow(c * 0.9478672986 + vec3(0.0521327014), vec3(2.4)),
    c * 0.0773993808,
    vec3(lessThanEqual(c, vec3(0.04045)))
  );
}

vec4 steLiveryTex(sampler2DArray tex, vec2 uv, float slot) {
  return texture(tex, vec3(clamp(uv, vec2(0.001), vec2(0.999)), slot));
}

vec4 steLiverySample(float slot, vec3 worldPos, vec3 worldNrm) {
  vec3 span = max(uLiveryMax - uLiveryMin, vec3(0.0001));
  vec3 n = clamp((worldPos - uLiveryMin) / span, 0.0, 1.0);
  vec3 N = normalize(worldNrm);
  float sideU = worldPos.x >= 0.0 ? (1.0 - n.z) : n.z;
  vec4 side = steLiveryTex(uLiverySide, vec2(sideU, n.y), slot);
  vec4 top = steLiveryTex(uLiveryTop, vec2(n.x, n.z), slot);
  float frontFace = step(0.0, N.z);
  float endU = mix(1.0 - n.x, n.x, frontFace);
  float endV = mix(n.y * 0.5, 0.5 + n.y * 0.5, frontFace);
  vec4 ends = steLiveryTex(uLiveryEnds, vec2(endU, endV), slot);
  float up = smoothstep(0.18, 0.52, N.y);
  float wSide = pow(abs(N.x), 5.0) * (1.0 - up * 0.78);
  float wTop = pow(max(N.y, 0.0), 2.1) + up * 1.7;
  float wEnd = pow(abs(N.z), 5.0) * (1.0 - up * 0.7);
  float sumw = max(wSide + wTop + wEnd, 0.0001);
  return (side * wSide + top * wTop + ends * wEnd) / sumw;
}

vec4 steLiveryPick(vec4 side, vec4 top, vec4 ends, vec3 N) {
  float ax = abs(N.x);
  float ay = max(N.y, 0.0);
  float az = abs(N.z);
  float topW = smoothstep(0.5, 0.68, ay) * step(ax, ay + 0.02) * step(az, ay + 0.02);
  float endW = (1.0 - topW) * smoothstep(ax + 0.02, ax + 0.16, az);
  float sideW = max(0.0, 1.0 - topW - endW);
  float sumw = max(sideW + topW + endW, 0.0001);
  return (side * sideW + top * topW + ends * endW) / sumw;
}

vec4 steLiverySampleZone(float slot, vec3 worldPos, vec3 worldNrm, int zone) {
  vec3 span = max(uLiveryMax - uLiveryMin, vec3(0.0001));
  vec3 n = clamp((worldPos - uLiveryMin) / span, 0.0, 1.0);
  vec3 N = normalize(worldNrm);
  float sideU = worldPos.x >= 0.0 ? (1.0 - n.z) : n.z;
  vec4 side = steLiveryTex(uLiverySide, vec2(sideU, n.y), slot);
  vec4 top = steLiveryTex(uLiveryTop, vec2(n.x, n.z), slot);
  float frontFace = step(0.0, N.z);
  float endU = mix(1.0 - n.x, n.x, frontFace);
  float endV = mix(n.y * 0.5, 0.5 + n.y * 0.5, frontFace);
  vec4 ends = steLiveryTex(uLiveryEnds, vec2(endU, endV), slot);
  if (zone == 0) {
    float lip = smoothstep(0.55, 0.22, N.y) * smoothstep(0.62, 0.9, N.z);
    return mix(top, ends, lip * 0.18);
  }
  if (zone == 2) {
    return top;
  }
  if (zone == 5 || zone == 6) {
    float flank = smoothstep(0.42, 0.72, abs(N.x)) * (1.0 - smoothstep(0.55, 0.82, abs(N.z)));
    float deck = smoothstep(0.7, 0.9, N.y);
    vec4 face = mix(ends, side, flank);
    return mix(face, top, deck * 0.22);
  }
  if (zone == 4) {
    float lid = smoothstep(0.28, 0.58, N.y);
    return mix(ends, top, lid);
  }
  if (zone == 1 || zone == 3) {
    float deck = smoothstep(0.68, 0.86, N.y);
    float nose = smoothstep(0.55, 0.82, abs(N.z)) * (1.0 - smoothstep(0.35, 0.62, abs(N.x)));
    vec4 flank = mix(side, top, deck);
    return mix(flank, ends, nose * 0.35);
  }
  return steLiveryPick(side, top, ends, N);
}
`

export const DESIGN_GLSL = /* glsl */ `
float steHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float steNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = steHash(i);
  float n100 = steHash(i + vec3(1.0, 0.0, 0.0));
  float n010 = steHash(i + vec3(0.0, 1.0, 0.0));
  float n110 = steHash(i + vec3(1.0, 1.0, 0.0));
  float n001 = steHash(i + vec3(0.0, 0.0, 1.0));
  float n101 = steHash(i + vec3(1.0, 0.0, 1.0));
  float n011 = steHash(i + vec3(0.0, 1.0, 1.0));
  float n111 = steHash(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}

float steFbm(vec3 p) {
  float v = 0.0;
  float a = 0.52;
  for (int i = 0; i < 5; i++) {
    v += a * steNoise(p);
    p = p * 2.07 + vec3(1.7, 9.2, 3.4);
    a *= 0.5;
  }
  return v;
}

float steStarLayer(vec3 p, float scale, float thresh, float size) {
  vec3 g = p * scale;
  vec3 id = floor(g);
  vec3 f = fract(g) - 0.5;
  float h = steHash(id);
  float star = smoothstep(thresh, thresh + 0.018, h);
  float d = length(f);
  float core = smoothstep(size, size * 0.12, d);
  float glow = smoothstep(size * 1.85, size * 0.35, d) * 0.35;
  return star * (core + glow);
}

vec3 steApplyDesign(int designId, vec3 worldPos, vec3 worldNrm, vec3 primary, vec3 secondary, vec3 accent) {
  if (designId == 5) {
    return worldPos.x < 0.0 ? primary : secondary;
  }

  if (designId == 6) {
    vec3 col = primary;
    float nebula = steFbm(worldPos * 1.35);
    float haze = steFbm(worldPos * 3.4 + 8.1);
    col = mix(col, accent, 0.06 + nebula * 0.28);
    col = mix(col, primary * 0.55 + accent * 0.45, haze * 0.16);
    float stars = 0.0;
    stars += steStarLayer(worldPos, 13.0, 0.925, 0.22);
    stars += steStarLayer(worldPos + 2.7, 27.0, 0.948, 0.16);
    stars += steStarLayer(worldPos - 1.3, 51.0, 0.962, 0.11);
    col = mix(col, secondary, clamp(stars * 1.95, 0.0, 1.0));
    return col;
  }

  return primary;
}
`
