# Performance After Optimization

Measured from `npm run build` after the first optimization pass.

| Metric | Before | After |
|---|---:|---:|
| Initial JavaScript | 390.52 KB raw / 133.95 KB gzip | 157.12 KB raw / 51.62 KB gzip |
| Lazy 3D JavaScript | 809.79 KB raw / 214.37 KB gzip | 822.92 KB raw / 222.48 KB gzip |
| CSS | 12.82 KB raw / 3.93 KB gzip | 14.39 KB raw / 4.01 KB gzip |
| Initial HTML | 1.27 KB raw / 0.58 KB gzip | 1.27 KB raw / 0.58 KB gzip |
| Mailbox addition | Not present | CSS 5.68 KB gzip; initial JS 53.58 KB gzip |
| Spacing + light-background pass | Not present | CSS 26.44 KB raw / 6.36 KB gzip |
| Story spacing + How it works | Not present | CSS 30.68 KB raw / 7.12 KB gzip; initial JS 54.73 KB gzip |
| 3D render loop | Continuous | Demand rendering |
| Smooth-scroll main-thread work | Lenis + GSAP | Removed; native scroll |
| Animation library bundle | GSAP + Lenis + Framer Motion | Removed |
| Backdrop blur | Used for nav/cards | Removed |

## Budget status

- Initial JS: passes (53.58 KB gzip after mailbox, below 200 KB).
- Mailbox section: estimated added gzip size is 3.64 KB (1.67 KB CSS delta plus 1.97 KB JS delta), below 15 KB.
- Spacing and light-background styles add about 0.68 KB gzip over the mailbox CSS bundle, below the 2 KB target.
- The story-flow pass adds about 0.76 KB CSS gzip and 1.12 KB initial-JS gzip over the prior build, below the 6 KB combined budget.
- Lazy 3D: passes by gzip (222.48 KB, below 350 KB).
- Build and lint: pass.
- Static/Lite mode: available in the footer and automatically enabled for save-data, slow connections, reduced motion and low-tier devices.
- Lighthouse, network throttling, formal FPS, and mobile screenshots were not measurable from this environment.

## Remaining review

The Three.js scene chunk remains large in raw size because it includes the renderer, but it stays below the 350 KB gzip target. Further Lighthouse and FPS validation require Chrome or Playwright with browser binaries.
