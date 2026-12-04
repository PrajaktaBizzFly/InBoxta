# Performance Baseline

Measured from the production build before optimization.

| Item | Raw | Gzip |
|---|---:|---:|
| App JavaScript | 390.52 KB | 133.95 KB |
| Lazy 3D JavaScript | 809.79 KB | 214.37 KB |
| CSS | 12.82 KB | 3.93 KB |
| HTML | 1.27 KB | 0.58 KB |

Top 5 heaviest items:
1. React Three Fiber/Three.js/Drei scene chunk: 809.79 KB raw / 214.37 KB gzip.
2. Application JavaScript with Lenis, GSAP, Framer Motion and page logic: 390.52 KB raw / 133.95 KB gzip.
3. Continuous `always` WebGL rendering in the scene.
4. Floating-card, ring, vault and team animation in every frame.
5. Lenis smooth scrolling plus GSAP ScrollTrigger and scroll-linked state.

Lighthouse and browser FPS were not available in the first local measurement pass.
