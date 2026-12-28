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

float steStarLayer(vec3 p, float scale, float thresh) {
  vec3 g = p * scale;
  vec3 id = floor(g);
  vec3 f = fract(g) - 0.5;
  float h = steHash(id);
  float star = smoothstep(thresh, thresh + 0.03, h);
  float d = length(f);
  float core = smoothstep(0.32, 0.04, d);
  return star * core;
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
    float nebula = steHash(floor(worldPos * 2.6));
    col = mix(col, accent, 0.08 + nebula * 0.22);
    float stars = 0.0;
    stars += steStarLayer(worldPos, 14.0, 0.93);
    stars += steStarLayer(worldPos + 2.7, 26.0, 0.95);
    stars += steStarLayer(worldPos - 1.3, 48.0, 0.965);
    col = mix(col, secondary, clamp(stars * 1.8, 0.0, 1.0));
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
