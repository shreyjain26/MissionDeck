// Two small programs that run on the graphics card, written in GLSL.

// Runs once per star: where is it on screen, how big and how bright?
export const starVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uTime;
  uniform float uTwinkle; // 0 = steady
  uniform float uBrightness; // 1 = normal
  attribute float absoluteMagnitude;
  attribute vec3 starColor;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBrightness;
  varying float vRadius;

  void main() {
    vec4 fromShip = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * fromShip;
    gl_Position.z = 0.0; // depth isn't used, so no star is ever too near or too far

    // How bright the star looks from here. Lower magnitude means brighter.
    float parsecs = max(length(fromShip.xyz), 1e-9);
    float magnitude = absoluteMagnitude + 5.0 * (log2(parsecs) / log2(10.0) - 1.0);

    // 0 = the faintest the eye can see (6.5), 1 = as bright as Sirius (-1.5).
    vBrightness = clamp((6.5 - magnitude) / 8.0, 0.0, 1.0);
    float visible = 1.0 - smoothstep(6.5, 7.5, magnitude);

    // Each star gets its own rhythm, so they don't all twinkle together.
    float rhythm = float(gl_VertexID) * 2.4;
    float twinkle = 1.0 + uTwinkle * sin(uTime * (2.0 + mod(rhythm, 3.0)) + rhythm);

    // The brightest stars go above plain white, so they glow (see Layers.tsx).
    vColor = starColor * uBrightness * (1.0 + 2.0 * vBrightness * vBrightness);
    vAlpha = visible * mix(0.4, 1.0, vBrightness) * twinkle;
    vRadius = mix(2.0, 14.0, vBrightness * vBrightness); // in screen pixels
    gl_PointSize = 2.0 * vRadius * uPixelRatio;
  }
`

// Runs once per pixel of each star: a bright centre with a soft glow around it.
export const starFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBrightness;
  varying float vRadius;

  void main() {
    float fromCentre = length(gl_PointCoord - 0.5) * 2.0; // 1 = the edge
    if (fromCentre > 1.0) discard;

    float pixels = fromCentre * vRadius / mix(1.0, 2.6, vBrightness);
    float centre = exp(-pixels * pixels);
    float glow = 0.5 * vBrightness * pow(1.0 - fromCentre, 2.0);

    gl_FragColor = vec4(vColor, vAlpha * (centre + glow));
    #include <colorspace_fragment>
  }
`
