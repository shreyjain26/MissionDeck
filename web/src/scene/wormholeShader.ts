import { NOISE } from './noise'

// A sheet of glass right in front of the camera.
export const wormholeVertexShader = /* glsl */ `
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

export const wormholeFragmentShader = /* glsl */ `
  uniform float uStage;
  uniform float uTime;
  uniform float uCalm;
  uniform vec2 uShape;
  uniform float uMiddle;
  uniform vec3 uColor;
  varying vec2 vPlace;
  ${NOISE}

  // The tunnel winds. This is where its middle is, at a depth.
  vec2 bend(float depth) {
    return vec2(sin(depth * 0.23) + 0.5 * sin(depth * 0.11 + 1.0), cos(depth * 0.19)) * 0.55;
  }

  // The colour of the wall that a spot on the screen looks at.
  vec3 wall(vec2 place, float travelled) {
    // How deep is the wall here? The middle depends on the depth, so guess and improve.
    float depth = 1.0 / max(length(place), 0.02);
    vec2 here = place;
    for (int i = 0; i < 4; i++) {
      here = place - (bend(travelled + depth) - bend(travelled)) / max(depth, 1.0) * 0.55;
      depth = 1.0 / max(length(here), 0.02);
    }
    float far = clamp(depth / 14.0, 0.0, 1.0);
    vec2 around = here / max(length(here), 0.0001); // instead of an angle: it has no seam
    float along = travelled + depth;

    // Gas stretched along the tunnel, with bright threads in it.
    float gas = blobs(vec3(around * 2.2, along * 0.35));
    gas = 0.6 * gas + 0.4 * blobs(vec3(around * 5.0 + gas, along * 0.9));
    float thread = 1.0 - abs(2.0 * blobs(vec3(around * 7.0 + gas * 1.5, along * 0.28 + 9.0)) - 1.0);
    thread = pow(thread, 9.0);
    float spark = pow(blobs(vec3(around * 38.0, along * 1.3)), 16.0);
    float rib = pow(0.5 + 0.5 * sin(along * 1.9 + gas * 5.0), 10.0);

    vec3 deep = vec3(0.012, 0.02, 0.07);
    vec3 glow = mix(vec3(0.12, 0.32, 1.0), uColor, 0.38);
    vec3 hot = mix(vec3(0.75, 0.9, 1.0), uColor, 0.25);
    vec3 color = mix(deep, glow * 0.75, smoothstep(0.32, 0.85, gas));
    color += hot * thread * 0.9 + glow * rib * 0.16 + hot * spark * 2.2;
    color *= mix(1.0, 0.35, far);                     // the far part is dim ...
    color += hot * pow(far, 2.5) * 1.6;               // ... except for the light at the end
    return pow(color, vec3(1.7)) * smoothstep(0.0, 1.2, depth); // richer colours, darker gaps
  }

  void main() {
    vec2 place = vPlace * uShape - vec2(0.0, uMiddle);
    float away = length(place);
    float corner = length(uShape) + uMiddle + 0.3;

    // A calm version for visitors who want less motion: a still, dim picture of the
    // tunnel fades in and out, and nothing moves.
    if (uCalm > 0.5) {
      float shown = uStage <= 1.0 ? uStage : 2.0 - uStage;
      gl_FragColor = vec4(wall(place, 0.0) * 0.6, shown);
      #include <colorspace_fragment>
      return;
    }

    vec3 color = wall(place, uTime * 5.5);
    float wobble = 0.05 * (blobs(vec3(place / max(away, 0.001) * 2.0, uTime * 1.5)) - 0.5);
    float entering = uStage < 1.0 ? pow(uStage, 2.6) * corner : 1000.0;
    float leaving = uStage > 1.0 ? pow(uStage - 1.0, 2.2) * corner : -1.0;

    // Around both mouths light is bent into a thin, bright ring.
    float edge = uStage < 1.0 ? entering : leaving;
    float ring = uStage == 1.0 ? 0.0 : exp(-abs(away - edge * (1.0 + wobble)) / (0.012 + 0.05 * edge));
    float inside = 1.0;
    if (uStage < 1.0) inside = 1.0 - smoothstep(entering * 0.97, entering * 1.01, away * (1.0 - wobble));
    if (uStage > 1.0) inside = smoothstep(leaving * 0.97, leaving * 1.01, away * (1.0 - wobble));

    vec3 light = mix(vec3(0.7, 0.88, 1.0), uColor, 0.3);
    gl_FragColor = vec4(color * inside + light * ring * 1.5, max(inside, ring));
    #include <colorspace_fragment>
  }
`
