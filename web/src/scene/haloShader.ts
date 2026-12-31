import { NOISE } from './noise'

// Draws what surrounds a body, on a ball slightly bigger than the body itself.
// The logdepthbuf lines are Three.js's own code for the logarithmic depth buffer.

export const haloVertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vPlace; // where on the ball, turning with the body
  varying vec3 vNormalView;
  varying vec3 vToShip;

  void main() {
    vPlace = normalize(position);
    vNormalView = normalize(normalMatrix * normal);
    vec4 fromShip = modelViewMatrix * vec4(position, 1.0);
    vToShip = -fromShip.xyz;
    gl_Position = projectionMatrix * fromShip;
    #include <logdepthbuf_vertex>
  }
`

const START = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uSize; // radius of this ball, where the body itself is 1
  uniform vec3 uToSun;
  varying vec3 vPlace;
  varying vec3 vNormalView;
  varying vec3 vToShip;
  ${NOISE}

  /** How far from the middle of the body this line of sight passes: 1 = just past its edge. */
  float missDistance() {
    float facing = clamp(dot(normalize(vNormalView), normalize(vToShip)), 0.0, 1.0);
    return uSize * sqrt(1.0 - facing * facing);
  }
  /** 0 at night, 1 by day. */
  float daylight() {
    vec3 sun = normalize((viewMatrix * vec4(uToSun, 0.0)).xyz);
    return smoothstep(-0.15, 0.35, dot(normalize(vNormalView), sun));
  }
  /** A thin layer of air: brightest at the edge, fading quickly outside it. */
  float air(float miss) {
    return miss < 1.0 ? pow(miss, 9.0) : exp((1.0 - miss) / 0.013);
  }
  /** Curtains of light in a ring around each pole, at night. 'edge' is how far north: 0 to 1. */
  float aurora(float edge) {
    float height = abs(vPlace.y);
    float ring = smoothstep(edge, edge + 0.05, height) * (1.0 - smoothstep(edge + 0.07, edge + 0.11, height));
    float curtains = blobs(vec3(vPlace.x * 14.0, vPlace.z * 14.0, uTime * 0.35));
    float rays = blobs(vec3(vPlace.x * 60.0, vPlace.z * 60.0, uTime * 0.8));
    return ring * smoothstep(0.4, 0.8, curtains) * (0.5 + rays);
  }
  /** Now and then a spot of cloud lights up at night. Never with less motion: time stands still. */
  float lightning() {
    if (uTime == 0.0) return 0.0;
    vec3 cell = floor(vPlace * 7.0);
    float moment = floor(uTime * 2.5 + random(cell) * 10.0);
    float struck = step(0.985, random(cell + moment * 0.37));
    float spot = 1.0 - smoothstep(0.0, 0.45, length(fract(vPlace * 7.0) - 0.5));
    return struck * spot * exp(-4.0 * fract(uTime * 2.5 + random(cell) * 10.0));
  }
`

export const airShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    gl_FragColor = vec4(uColor * air(missDistance()) * daylight() * 0.6, 1.0);
    #include <colorspace_fragment>
  }
`

// A thick, bright layer of air over clouds of acid, with lightning on the night side.
export const venusHaloShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    float miss = missDistance();
    float day = daylight();
    float glow = miss < 1.0 ? pow(miss, 4.0) : exp((1.0 - miss) / 0.02);
    vec3 light = uColor * glow * (day * 0.75 + 0.05); // the air bends some light to the night side
    if (miss < 1.0) light += vec3(0.8, 0.85, 1.0) * lightning() * (1.0 - day);
    gl_FragColor = vec4(light, 1.0);
    #include <colorspace_fragment>
  }
`

// The strongest northern lights of all the planets, and lightning between the clouds.
export const jupiterHaloShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    float miss = missDistance();
    float day = daylight();
    vec3 light = uColor * air(miss) * day * 0.3;
    if (miss < 1.0) {
      light += vec3(0.45, 0.35, 1.0) * aurora(0.87) * (1.4 - day);
      light += vec3(0.8, 0.85, 1.0) * lightning() * (1.0 - day);
    }
    gl_FragColor = vec4(light, 1.0);
    #include <colorspace_fragment>
  }
`

// Long white wisps, torn along by the wind. Each latitude blows at its own speed.
export const neptuneHaloShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    float miss = missDistance();
    float wind = uTime * 0.12 * (0.4 + abs(vPlace.y));
    vec3 blown = vec3(
      vPlace.x * cos(wind) - vPlace.z * sin(wind),
      vPlace.y,
      vPlace.x * sin(wind) + vPlace.z * cos(wind)
    );
    float wisps = blobs(blown * vec3(4.0, 34.0, 4.0)) * blobs(blown * vec3(9.0, 60.0, 9.0) + 7.0);
    float clouds = miss < 1.0 ? smoothstep(0.36, 0.62, wisps) * 0.55 : 0.0;
    gl_FragColor = vec4((uColor * air(miss) * 0.8 + vec3(0.85, 0.93, 1.0) * clouds) * daylight(), 1.0);
    #include <colorspace_fragment>
  }
`

// Blue air, and curtains of green light around the poles at night.
export const earthHaloShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    float miss = missDistance();
    float day = daylight();
    vec3 light = uColor * air(miss) * day * 0.7;
    if (miss < 1.0) light += vec3(0.15, 1.0, 0.45) * aurora(0.86) * (1.0 - day) * 0.9;
    gl_FragColor = vec4(light, 1.0);
    #include <colorspace_fragment>
  }
`

// Thin dusty air, and dust storms drifting across the ground.
export const marsHaloShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    float miss = missDistance();
    vec3 wind = vec3(uTime * 0.06, 0.0, uTime * 0.04);
    float dust = 0.6 * blobs(vPlace * 3.5 + wind) + 0.4 * blobs(vPlace * 11.0 + wind * 2.5);
    float storm = miss < 1.0 ? smoothstep(0.5, 0.75, dust) * 0.3 : 0.0;
    gl_FragColor = vec4(uColor * (air(miss) * 0.35 + storm) * daylight(), 1.0);
    #include <colorspace_fragment>
  }
`

// Flickering rays around the Sun and other stars.
export const coronaShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    float miss = missDistance();
    if (miss < 1.0) discard;
    vec2 around = normalize(normalize(vNormalView).xy);
    float outward = (miss - 1.0) / (uSize - 1.0); // 0 at the surface, 1 at the end
    float rays = 0.6 * blobs(vec3(around * 5.0, outward * 1.5 - uTime * 0.25))
               + 0.4 * blobs(vec3(around * 17.0, outward * 2.0 - uTime * 0.5));
    float glow = pow(1.0 - outward, 3.0) * smoothstep(0.2, 0.8, rays + 0.35 * (1.0 - outward));
    gl_FragColor = vec4(uColor * glow * 0.9, 1.0);
    #include <colorspace_fragment>
  }
`
