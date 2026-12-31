// Draws the surface of the Sun and other stars: slowly boiling gas, darker at the edge.
// The logdepthbuf lines are Three.js's own code for the logarithmic depth buffer.

export const surfaceVertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vPlace; // where on the ball, from -1 to 1
  varying float vFacing; // 1 = facing us, 0 = at the edge

  void main() {
    vPlace = normalize(position);
    vec4 fromShip = modelViewMatrix * vec4(position, 1.0);
    vFacing = dot(normalize(normalMatrix * normal), normalize(-fromShip.xyz));
    gl_Position = projectionMatrix * fromShip;
    #include <logdepthbuf_vertex>
  }
`

export const surfaceFragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uColor;
  uniform float uTime;
  varying vec3 vPlace;
  varying float vFacing;

  float random(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  // Smooth random blobs: random values on a grid, blended in between.
  float blobs(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(random(cell), random(cell + vec3(1, 0, 0)), f.x),
          mix(random(cell + vec3(0, 1, 0)), random(cell + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(random(cell + vec3(0, 0, 1)), random(cell + vec3(1, 0, 1)), f.x),
          mix(random(cell + vec3(0, 1, 1)), random(cell + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }

  void main() {
    #include <logdepthbuf_fragment>
    vec3 drift = vec3(0.0, uTime * 0.05, uTime * 0.03);
    float gas = 0.3 * blobs(vPlace * 7.0 + drift)
              + 0.35 * blobs(vPlace * 22.0 - drift)
              + 0.35 * blobs(vPlace * 55.0 + drift);
    float edge = mix(0.35, 1.0, sqrt(clamp(vFacing, 0.0, 1.0)));

    // Cooler gas is darker. Values above 1 make it glow (see Layers.tsx).
    vec3 hot = pow(uColor, vec3(2.2)) * 3.4; // the power makes the colour stronger
    vec3 cool = hot * pow(uColor, vec3(1.5)) * 0.7; // the same colour, but deeper
    gl_FragColor = vec4(mix(cool, hot, smoothstep(0.25, 0.7, gas)) * edge, 1.0);
    #include <colorspace_fragment>
  }
`
