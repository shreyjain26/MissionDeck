# Performance

Measured with `cd web && pnpm measure` on 31 December 2026, on Shrey's Mac (Apple M5 Pro).

"Before" is the site at the end of Phase 6, "after" is the end of Phase 7. The page opens at Earth.

## Laptop (1440 × 900, 10 Mbit/s)

| | Before | After |
| --- | --- | --- |
| Something on screen | 0.6 s | 0.1 s |
| Stars arrived | 0.8 s | 0.4 s |
| Last planet map arrived | 3.2 s | 1.3 s |
| Downloaded | 3.73 MB | 1.11 MB |
| Frames per second, without a limit | 687 | 751 |

## Imitated phone (Pixel 7 screen, 4 Mbit/s, processor four times slower)

| | Before | After |
| --- | --- | --- |
| Something on screen | 1.2 s | 0.3 s |
| Stars arrived | 2.5 s | 1.1 s |
| Last planet map arrived | 3.5 s | 2.9 s |
| Downloaded | 1.47 MB | 1.11 MB |
| Frames per second, without a limit | 736 | 771 |

**The phone's frame rate says nothing about a real phone.** The graphics card is still the Mac's. Only the loading times are a fair imitation. Small differences between frame rates are noise.

## Targets

| | Target | Result |
| --- | --- | --- |
| First view | under 5 s | 1.3 s on the laptop, 2.9 s on the imitated phone |
| Laptop | 60 FPS | reached |
| Mid-range phone | 30 FPS | **not measured yet** |

## On a slow device

The picture gets simpler in steps (`QUALITY` in `web/src/scene/displayStore.ts`). Tried in a browser without a graphics card, at twice the normal sharpness: it went from 2880 pixels wide to 1080 in 26 seconds.
