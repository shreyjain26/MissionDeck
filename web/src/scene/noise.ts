// Smooth random blobs in GLSL, shared by the shaders for gas, dust and northern lights.
export const NOISE = /* glsl */ `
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
`
