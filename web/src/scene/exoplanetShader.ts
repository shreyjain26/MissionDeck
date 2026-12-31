import type { Look } from '../world/systems'
import { NOISE } from './noise'

// Imagined surfaces for planets that nobody has seen up close. No maps: the graphics card
// works out every point from noise. uSeed makes two planets of the same kind differ.

export const exoplanetVertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vPlace; // where on the ball, along the same axes as the stars
  varying float vFacing; // 1 = facing us, 0 = at the edge

  void main() {
    vPlace = normalize(position);
    vec4 fromShip = modelViewMatrix * vec4(position, 1.0);
    vFacing = dot(normalize(normalMatrix * normal), normalize(-fromShip.xyz));
    gl_Position = projectionMatrix * fromShip;
    #include <logdepthbuf_vertex>
  }
`

// Each look fills in `ground` (lit by the star) and `glow` (shines by itself).
const LOOKS: Record<Look, string> = {
  // A dark crust with glowing cracks, molten where the star is overhead.
  lava: /* glsl */ `
    float cracks = abs(layers(p * 4.0) - 0.5) + abs(blobs(p * 13.0) - 0.5) * 0.25;
    float melted = smoothstep(0.55, 0.95, noon + (layers(p * 5.0 + uTime * 0.01) - 0.5) * 0.5);
    float heat = max(1.0 - smoothstep(0.0, 0.09, cracks), melted * 0.8);
    ground = vec3(0.16, 0.12, 0.11) * (0.5 + layers(p * 9.0));
    glow = vec3(1.9, 0.42, 0.06) * heat * (0.75 + 0.5 * blobs(p * 6.0 + uTime * 0.15));
  `,
  // Bare rock with dark plains and pale dust.
  rock: /* glsl */ `
    float height = layers(p * 3.0);
    vec3 dust = mix(vec3(0.62, 0.45, 0.33), vec3(0.52, 0.50, 0.48), uSeed);
    ground = mix(dust * 0.35, dust, smoothstep(0.35, 0.65, height));
    ground *= 0.7 + 0.6 * layers(p * 16.0);
  `,
  // Seas, land, ice at the poles and drifting clouds.
  ocean: /* glsl */ `
    float land = smoothstep(0.52, 0.56, layers(p * 2.4));
    vec3 soil = mix(vec3(0.30, 0.34, 0.16), vec3(0.50, 0.36, 0.22), layers(p * 7.0));
    ground = mix(vec3(0.02, 0.10, 0.26), soil, land);
    ground = mix(ground, vec3(0.85, 0.92, 0.97), smoothstep(0.80, 0.90, abs(p.z) + layers(p * 6.0) * 0.12));
    float clouds = smoothstep(0.50, 0.72, layers(p * vec3(3.0, 3.0, 5.0) + vec3(uTime * 0.02, uTime * 0.012, 0.0)));
    ground = mix(ground, vec3(0.95), clouds * 0.85);
  `,
  // Frozen, except for a round sea that always faces the star: an "eyeball" planet.
  ice: /* glsl */ `
    float cracks = 1.0 - smoothstep(0.0, 0.05, abs(layers(p * 4.0) - 0.5));
    ground = mix(vec3(0.80, 0.88, 0.95), vec3(0.42, 0.60, 0.72), cracks * 0.8);
    ground *= 0.8 + 0.4 * layers(p * 8.0);
    float sea = smoothstep(0.80, 0.86, noon + (layers(p * 7.0) - 0.5) * 0.16);
    ground = mix(ground, vec3(0.03, 0.16, 0.32), sea);
  `,
  // Deep haze that hides everything: soft, slow bands.
  haze: /* glsl */ `
    float soft = blobs(vec3(p.xy * 1.5, p.z * 5.0) + uTime * 0.015);
    vec3 pale = 0.68 + 0.22 * cos(6.28 * (uSeed + vec3(0.0, 0.2, 0.42)));
    ground = pale * (0.75 + 0.3 * soft);
  `,
  // Bands of cloud and a few round storms.
  giant: /* glsl */ `
    vec3 stirred = p + (vec3(layers(p * 5.0), layers(p * 5.0 + 9.0), 0.0) - 0.5) * 0.12;
    float bands = 0.5 + 0.5 * sin(stirred.z * 24.0 + layers(vec3(p.xy * 2.0, p.z * 9.0) + uTime * 0.02) * 4.0);
    vec3 cream = 0.72 + 0.18 * cos(6.28 * (uSeed + vec3(0.0, 0.12, 0.25)));
    ground = mix(cream * vec3(0.62, 0.50, 0.42), cream, bands);
  `,
  // So close to its star, or so young, that even the night side glows.
  'hot-giant': /* glsl */ `
    float bands = 0.5 + 0.5 * sin(p.z * 15.0 + layers(vec3(p.xy * 3.0 + uTime * 0.06, p.z * 8.0)) * 6.0);
    ground = mix(vec3(0.20, 0.07, 0.10), vec3(0.48, 0.20, 0.18), bands);
    glow = mix(vec3(0.50, 0.04, 0.07), vec3(0.95, 0.24, 0.08), bands) * (0.35 + 0.5 * layers(p * 5.0 + uTime * 0.05));
  `,
  // HD 189733 b: cobalt blue, with bits of glass blowing sideways in the wind.
  'blue-giant': /* glsl */ `
    float wind = uTime * 0.25;
    vec3 blown = vec3(p.x * cos(wind) - p.y * sin(wind), p.x * sin(wind) + p.y * cos(wind), p.z);
    float bands = layers(vec3(blown.xy * 2.5, p.z * 11.0));
    ground = mix(vec3(0.02, 0.07, 0.34), vec3(0.10, 0.28, 0.78), bands);
    float glass = blobs(blown * vec3(9.0, 9.0, 70.0)) * blobs(blown * vec3(20.0, 20.0, 110.0));
    ground += vec3(0.7, 0.85, 1.0) * smoothstep(0.45, 0.75, glass) * 0.7;
  `,
}

export function exoplanetFragmentShader(look: Look): string {
  return /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uSeed; // 0 to 1
  uniform float uTime;
  uniform vec3 uToStar;
  uniform vec3 uStarColor;
  varying vec3 vPlace;
  varying float vFacing;
  ${NOISE}

  /** Blobs of several sizes on top of each other, from 0 to 1. */
  float layers(vec3 at) {
    // A different shift for x, y and z, or the pattern would mirror itself.
    at += vec3(uSeed * 40.0, uSeed * 17.0 + 5.3, uSeed * 29.0 + 11.7);
    return 0.5 * blobs(at) + 0.27 * blobs(at * 2.1 + 3.0) + 0.15 * blobs(at * 4.3 + 7.0) + 0.08 * blobs(at * 8.7);
  }

  void main() {
    #include <logdepthbuf_fragment>
    vec3 p = normalize(vPlace);
    float noon = dot(p, uToStar); // 1 where the star is straight overhead
    vec3 ground = vec3(0.0);
    vec3 glow = vec3(0.0);
    ${LOOKS[look]}
    float day = smoothstep(-0.05, 0.9, noon);
    float edge = mix(0.55, 1.0, sqrt(clamp(vFacing, 0.0, 1.0)));
    vec3 light = mix(vec3(1.0), uStarColor, 0.5) * day * 1.05 + 0.02;
    gl_FragColor = vec4(ground * light * edge + glow * edge, 1.0);
    #include <colorspace_fragment>
  }
`
}
