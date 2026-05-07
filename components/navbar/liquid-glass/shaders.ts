/**
 * Shaders GLSL pour l'effet Liquid Glass.
 * Inspire de github.com/clayharmon/webgl-liquid-glass (MIT) — reimplemente
 * en TS strict pour notre stack. Voir NOTICE.md pour l'attribution.
 *
 * Effet: "verre liquide" — gradient subtil + bruit anime + halo specular,
 * compose au-dessus d'un fond `backdrop-filter` CSS (le canvas est purement
 * additif). Couleurs basees sur les CSS vars `--color-primary` / `--color-accent`.
 */

export const VERTEX_SHADER = /* glsl */ `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

export const FRAGMENT_SHADER = /* glsl */ `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;       // 0..1 normalise (resolution)
uniform vec3 u_colorPrimary;  // sRGB 0..1
uniform vec3 u_colorAccent;   // sRGB 0..1
uniform float u_intensity;    // 0..1 — reduit pour reduced-motion / low GPU

varying vec2 v_uv;

// Hash bruit cheap
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  vec2 uv = v_uv;
  vec2 p = uv;

  // Drift lent module par le pointer (parallaxe douce)
  float t = u_time * 0.06;
  vec2 drift = (u_pointer - 0.5) * 0.05 * u_intensity;
  vec2 pp = p + drift;

  // Bruit doux superpose (deux octaves)
  float n = noise(pp * 3.0 + vec2(t, -t * 0.7));
  n += 0.5 * noise(pp * 6.0 - vec2(t * 1.3, t));
  n /= 1.5;

  // "Specular" : un halo lumineux qui glisse
  float halo = smoothstep(0.55, 0.0, distance(pp, vec2(0.5 + sin(t * 1.7) * 0.25, 0.5 + cos(t * 1.3) * 0.25)));

  // Compose teinte
  vec3 base = mix(u_colorPrimary, u_colorAccent, n);
  vec3 col = base + halo * 0.18 * u_intensity;

  // Alpha tres bas — le canvas est un overlay subtil par-dessus le backdrop-filter
  float alpha = (0.05 + 0.10 * n + 0.12 * halo) * u_intensity;

  gl_FragColor = vec4(col, alpha);
}
`
