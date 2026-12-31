import { CONSTELLATIONS } from '../world/constellations'

const STRENGTH = `
  uniform float uStrength[${CONSTELLATIONS.length}]; // how clearly to show each constellation
  attribute float owner;
  varying float vStrength;
`

// Draws a line between two stars as a thin rectangle, measured in screen pixels,
// so the dots are the same size and spacing at any distance.
export const lineVertexShader = /* glsl */ `
  ${STRENGTH}
  uniform vec2 uScreen;
  attribute vec3 end;
  attribute vec2 corner; // which end (0 or 1), which side (-1 or 1)
  varying float vAlong;
  varying float vLength;
  varying float vAcross;

  void main() {
    vStrength = uStrength[int(owner + 0.5)];
    vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(end, 1.0);

    // w is the distance in front of us. If one end is behind, cut the line short.
    float limit = 0.01 * max(a.w, b.w);
    if (limit <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // both behind
    if (a.w < limit) a = mix(b, a, (b.w - limit) / (b.w - a.w));
    if (b.w < limit) b = mix(a, b, (a.w - limit) / (a.w - b.w));

    vec2 from = a.xy / a.w * uScreen * 0.5;
    vec2 to = b.xy / b.w * uScreen * 0.5;
    vLength = max(length(to - from), 0.001);
    vec2 along = (to - from) / vLength;
    vec2 across = vec2(-along.y, along.x);

    vAlong = corner.x * vLength;
    vAcross = corner.y * 3.0;
    gl_Position = vec4((mix(from, to, corner.x) + across * vAcross) / (uScreen * 0.5), 0.0, 1.0);
  }
`

export const lineFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vStrength;
  varying float vAlong;
  varying float vLength;
  varying float vAcross;

  void main() {
    float fromStar = min(vAlong, vLength - vAlong) - 14.0; // start just outside the ring
    if (fromStar < 0.0) discard;

    float dotCentre = mod(fromStar, 8.0) - 4.0;
    float dotShape = 1.0 - smoothstep(0.7, 1.7, length(vec2(dotCentre, vAcross)));
    float fade = mix(0.3, 1.0, abs(2.0 * vAlong / vLength - 1.0)); // faintest in the middle
    gl_FragColor = vec4(uColor, dotShape * fade * vStrength);
    #include <colorspace_fragment>
  }
`

// A thin ring around every star that belongs to a constellation.
export const ringVertexShader = /* glsl */ `
  ${STRENGTH}
  uniform float uPixelRatio;

  void main() {
    vStrength = uStrength[int(owner + 0.5)];
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = 0.0; // no depth, as in starShader.ts
    gl_PointSize = 24.0 * uPixelRatio;
  }
`

export const ringFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vStrength;

  void main() {
    float pixels = length(gl_PointCoord - 0.5) * 24.0;
    float ring = 1.0 - smoothstep(0.4, 1.3, abs(pixels - 9.0));
    gl_FragColor = vec4(uColor, ring * 0.8 * vStrength * vStrength);
    #include <colorspace_fragment>
  }
`
