# How MissionDeck handles scale

Read this before changing `web/src/world/coords.ts` or anything that places an object in the scene.

## In short (Shrey's summary)

The graphics card cannot handle the precision of very large numbers, so we have to give it smaller ones. We make the origin a floating one: the camera is the origin, and it stays so every time we move. We then only work with how far away things are from the ship, and in which direction, not their actual positions. Those values are much smaller.

## The problem

The Moon is about 384,000 km from Earth. The nearest star is about 40 trillion km away. One scene has to hold both.

The graphics card stores positions as 32-bit numbers, which keep only about 7 significant digits. The bigger the number, the coarser the steps between the values it can hold.

Our positions are measured from the Sun, so the Moon's `x` is about 71,774,938 km. At that size, 32-bit numbers are 8 km apart. If the ship is near the Moon and moves 1 km, the picture may not change at all. Then it suddenly jumps 8 km. That is the jitter we have to avoid.

**Changing units doesn't fix this.** Writing the same position as 71,774.938 thousand km needs just as many digits, and the steps are still about 8 km. The fix is to make the numbers small.

## Fix 1: floating origin

The camera stays at `(0, 0, 0)` and the universe moves around it.

JavaScript's own numbers are 64-bit, with about 16 digits. Near the Moon their steps are far smaller than a millimetre. So we keep true positions in 64-bit and subtract there:

```
position to draw = object's true position − ship's true position
```

Only this small result goes to the graphics card. With the ship 100 km above the Moon, the Moon's centre is about 1,837 km away, and the 32-bit steps shrink from 8 km to about 12 cm.

The order matters: **subtract first in 64-bit, then convert to 32-bit.** Once a position has been rounded, subtracting cannot bring the lost digits back.

Far objects still get large numbers, and that is fine. An error of a few km on something 150 million km away is much too small to see.

## Fix 2: two scale layers

| | Solar-system layer | Star layer |
| --- | --- | --- |
| Holds | Sun, Earth, Moon, Mars, landing sites | Stars, constellation lines |
| True positions | Kilometres from the Sun | Parsecs from the Sun |
| 1 unit in Three.js | 1,000 km | 1 parsec |
| Drawn | Second, on top | First, as the background |

A parsec is about 30.86 trillion km, or 3.26 light years.

Both layers use the same ship, camera and moment. The ship has **one** true position, in kilometres. The star layer divides it by the kilometres in a parsec; it never keeps its own copy.

This gives the right behaviour without extra rules:

- **Flying from Earth to Mars,** the stars look still. Even the nearest one shifts by less than a thousandth of a degree.
- **Flying 50 parsecs,** nearby stars slide past and Orion loses its shape, because its stars are at very different distances.

The solar-system layer also uses a logarithmic depth buffer. The depth buffer is how the graphics card decides which surface is in front. The logarithmic version copes with a surface 1 km away and a planet 100 million km away in the same picture, without flicker.

## What gets drawn

Size on screen needs no extra rule: the camera makes near things bigger and far things smaller.

We skip things that are **too small or too faint to see**, not things that are far away. A distance limit would remove the wrong stars: Rigel, in Orion, is about 860 light years away and still one of the brightest in the sky. The pipeline already leaves out most stars too faint for the eye.

## Rules

1. True positions are 64-bit and stay on the CPU: kilometres for the solar system, parsecs for stars.
2. The ship's true position is stored once, in kilometres from the Sun.
3. Subtract the ship's position before anything goes to Three.js. The camera never leaves `(0, 0, 0)`.
4. That conversion lives only in `web/src/world/coords.ts`.
5. Both layers keep the axes of the pipeline's data, where `z` points to Earth's north. Three.js normally treats `y` as up, so the camera is told that `z` is up; positions are never swapped around.
6. Never store true positions in a `Float32Array` or a Three.js buffer. **One exception:** `stars.bin` is already 32-bit, in parsecs. Its rounding error is tiny next to the distance to any star, so it can't be seen.

## If something looks wrong

| What you see | Likely cause |
| --- | --- |
| A planet shakes when the ship is close | Converted to 32-bit before subtracting the ship's position |
| Two surfaces flicker through each other | Logarithmic depth buffer is off |
| Stars disappear | `gl_Position.z = 0.0` was removed from the star shader, so the camera's far limit cuts them off |
| Stars slide during a short trip | Kilometres and parsecs mixed up |
