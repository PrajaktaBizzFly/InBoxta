# InBoxta Landing Page

Award-level, scroll-driven React landing page for InBoxta. It uses React 18, Vite, TypeScript, Tailwind CSS, GSAP ScrollTrigger, Lenis, Framer Motion, and React Three Fiber.

## Run

```bash
npm install
npm run dev
npm run build
npm run lint
```

Set `VITE_APP_URL` to the real sign-up URL. It defaults to `#`.
Set `VITE_APP_LOGIN_URL` to the app sign-in URL (leave empty to keep the `Log in` button as a non-navigating `#` link).

## Editing copy

All user-facing product copy is centralized in `src/content.ts`. Update plans, categories, privacy copy, and chapter text there. Do not add prices or unsupported product claims.

To use a final high-resolution logo, replace `public/brand/inboxta-icon-tile.svg` and `inboxta-mark.svg` (keep the filenames and the square 64 x 64 viewBox).

## Structure

- `src/App.tsx`: page structure and scroll orchestration
- `src/content.ts`: single copy source
- `src/styles/tokens.css`: design tokens (optional shared token location)
- `src/three/Scene.tsx`: lazy-loaded WebGL scene
- `src/hooks/useDeviceTier.ts`: low/mid/high rendering tier
- `src/hooks/useReducedMotion.ts`: motion preference

## Performance

The 3D chunk is lazy-loaded after first paint. Device tiers reduce instanced email count and DPR. Low-end/mobile settings use fewer objects and disable expensive visual effects. Reduced-motion mode removes the canvas and smooth scroll.

Production bundle status should be checked after dependency or scene changes. The current build is code-split, with the lazy scene stored separately from the initial application chunk.

## Lightweight rendering

The page uses native scrolling and demand-rendered WebGL. Continuous card and background animation has been removed. Phones, weak devices, reduced-motion users, save-data connections and slow network connections start in Lite mode; a persistent Lite mode toggle is in the footer.

The 3D scene is lazy-loaded after the page starts and has a 15-second fallback watchdog. See `docs/perf-before.md` and `docs/perf-after.md` for bundle measurements.

## Hero mailbox

`src/components/HeroMailbox.tsx` renders a CSS-only arched post box and six sample-mail cards using `content.heroMailbox`. The door opens and cards emerge into a 3x2 grid, then settle and sort. It loops through a 5.5-second play, 5-second rest and 0.9-second reset while visible. Lite mode and reduced-motion preferences use the final static state.

## Compact story layout

Story cards use a two-column CSS grid with natural card heights to preserve left-to-right reading order. Small differences between row heights remain as normal grid gaps rather than stretching cards. The former opposite-side story info cards were moved into each chapter's visual panel; the duplicate standalone hero focus panel was removed because its sample counts remain visible in the mailbox cards. Detect's three example task rows are consolidated into its compact visual panel, preserving their priorities and the shared sender-stated due time. Section viewport-height floors and card equal-height rules were removed to shorten scrolling.

## Validation

- Production build: pass
- Dev server: pass
- Approval and team interactions: implemented and keyboard-operable
- Mobile 375 px: visually checked
- Screenshots: `docs/screenshots/`
- Lighthouse: run in an environment with Chrome/Lighthouse for a formal score; this implementation targets the stated accessibility and performance budgets.
