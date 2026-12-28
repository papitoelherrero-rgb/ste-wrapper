export const DESIGN_INDEX: Record<string, number> = {
  none: 0,
  rallyRetro: 1,
  scorpion: 2,
  mintSide: 3,
  splitHalf: 4,
  starlight: 5,
  geoCamo: 6,
}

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
  vec3 span = max(uBoxMax - uBoxMin, vec3(0.0001));
  vec3 n = (worldPos - uBoxMin) / span;
  float ax = abs(worldPos.x) / max(uBoxMax.x, 0.0001);
  vec3 N = normalize(worldNrm);
  float side = smoothstep(0.35, 0.72, abs(N.x));
  float top = smoothstep(0.35, 0.75, N.y);

  if (designId == 1) {
    vec3 col = primary;
    float lower = step(0.16, n.y) * step(n.y, 0.30) * side;
    float mid = step(0.30, n.y) * step(n.y, 0.40) * side;
    float sweep = side * step(0.40, n.y) * step(n.y, 0.52) * step(0.18, n.z) * step(n.z, 0.72);
    col = mix(col, accent, lower);
    col = mix(col, secondary, max(mid, sweep));
    float hoodStripe = top * step(abs(worldPos.x), 0.085);
    float roofStripe = top * step(abs(worldPos.x), 0.07) * step(0.22, n.z) * step(n.z, 0.62);
    col = mix(col, secondary, max(hoodStripe, roofStripe));
    return col;
  }

  if (designId == 2) {
    float diag = n.z * 0.72 + n.y * 0.55 + worldPos.x * 0.08;
    vec3 col = primary;
    col = mix(col, secondary, step(0.62, diag));
    col = mix(col, accent, step(0.86, diag));
    float roofBand = top * step(0.55, n.z);
    col = mix(col, primary, roofBand * 0.0);
    return col;
  }

  if (designId == 3) {
    vec3 col = primary;
    float razor = side * step(0.28, n.y) * step(n.y, 0.58);
    float cut = step(0.22, n.z) * step(n.z, 0.78);
    float angle = step(n.y, 0.30 + (n.z - 0.22) * 0.42);
    float graphic = razor * cut * angle * step(0.62, ax);
    float slash = side * step(abs(n.y - (0.62 - n.z * 0.28)), 0.018);
    col = mix(col, secondary, max(graphic, slash));
    col = mix(col, accent, slash * 0.35);
    return col;
  }

  if (designId == 4) {
    return worldPos.x < 0.0 ? primary : secondary;
  }

  if (designId == 5) {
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

  if (designId == 6) {
    vec3 p = vec3(
      worldPos.x * 3.4 + worldPos.z * 1.1,
      worldPos.y * 3.8 - worldPos.x * 0.7,
      worldPos.z * 3.1 + worldPos.y * 0.9
    );
    vec3 cell = floor(p);
    float h = steHash(cell);
    float h2 = steHash(cell + 4.2);
    vec3 col = primary;
    col = mix(col, secondary, step(0.36, h));
    col = mix(col, accent, step(0.72, h2));
    return col;
  }

  return primary;
}
`
