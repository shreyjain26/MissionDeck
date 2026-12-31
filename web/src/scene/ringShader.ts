// Draws a planet's rings from a picture of one thin strip, with the planet's shadow on them.
// All directions are along the same axes as the stars.

export const ringVertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vFromPlanet;
  varying vec3 vToShip;
  varying vec3 vUp; // at a right angle to the rings

  void main() {
    vFromPlanet = mat3(modelMatrix) * position;
    vToShip = -(modelMatrix * vec4(position, 1.0)).xyz; // the ship is always at 0, 0, 0
    vUp = mat3(modelMatrix) * vec3(0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`

export const ringFragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D uStrip;
  uniform float uInner;
  uniform float uOuter;
  uniform float uPlanet; // the planet's radius
  uniform vec3 uToSun;
  varying vec3 vFromPlanet;
  varying vec3 vToShip;
  varying vec3 vUp;

  void main() {
    #include <logdepthbuf_fragment>
    float across = (length(vFromPlanet) - uInner) / (uOuter - uInner);
    vec4 ring = texture2D(uStrip, vec2(across, 0.5));

    // In the shadow: behind the planet, and closer to its middle line than its radius.
    float towardsSun = dot(vFromPlanet, uToSun);
    float offLine = length(vFromPlanet - towardsSun * uToSun);
    float lit = towardsSun > 0.0 ? 1.0 : smoothstep(uPlanet * 0.98, uPlanet * 1.02, offLine);
    // From the side the Sun doesn't shine on, only light that leaks through is left.
    float sameSide = step(0.0, dot(uToSun, vUp) * dot(vToShip, vUp));

    gl_FragColor = vec4(ring.rgb * 1.5 * mix(0.04, 1.0, lit) * mix(0.4, 1.0, sameSide), ring.a);
    #include <colorspace_fragment>
  }
`
