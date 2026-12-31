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
`

// Blue air, and curtains of green light around the poles at night.
export const earthHaloShader = /* glsl */ `
  ${START}
  void main() {
    #include <logdepthbuf_fragment>
    float miss = missDistance();
    float day = daylight();

    float height = abs(vPlace.y);
    float ring = smoothstep(0.86, 0.91, height) * (1.0 - smoothstep(0.93, 0.97, height));
    float curtains = blobs(vec3(vPlace.x * 14.0, vPlace.z * 14.0, uTime * 0.35));
    float rays = blobs(vec3(vPlace.x * 60.0, vPlace.z * 60.0, uTime * 0.8));
    float aurora = ring * smoothstep(0.4, 0.8, curtains) * (0.5 + rays) * (1.0 - day);

    vec3 light = uColor * air(miss) * day * 0.7;
    if (miss < 1.0) light += vec3(0.15, 1.0, 0.45) * aurora * 0.9;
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
