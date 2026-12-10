# Agent rules for Recipe Box

Recipe Box is a recipe website for one person on their own phone. Read `README.md` and `docs/ai-brief.md` first; they bind you.

## Stack

Plain TypeScript with Vite as a multi-page static site (no framework). Vitest for unit tests, ESLint for linting, Playwright for browser checks. There is no server.

Pages are real HTML files so each opens from its own address: `index.html` (`/`), `recipes/index.html` (`/recipes/`), `shopping-list/index.html` (`/shopping-list/`). Add a new page to `build.rollupOptions.input` in `vite.config.ts`. Keep the Vite `base` relative (`./`) so the site works under a repo sub-path on GitHub Pages, and use relative links between pages.

## Commands

- `npm ci` — install exactly what `package-lock.json` says.
- `npm run dev` — dev server at http://localhost:5173/.
- `npm run typecheck` — TypeScript, no output files.
- `npm run lint` — ESLint.
- `npm test` — Vitest unit tests.
- `npm run build` — build the site into `dist/`.
- `npm run check` — typecheck, lint, test and build. It must pass before any change is done.
- `npm run e2e` — Playwright browser checks against the local dev server (phone-sized screen).

## Layout rules (phone first)

- Design for a phone-sized screen first, used in a kitchen with messy hands. Every page keeps the viewport meta tag and uses `src/styles.css`.
- Base font at least 20px. Light, plain colours. Buttons and links are at least 48px tall and wide, with space between them.
- No need to pinch-zoom: text is readable and steps are clear at phone width.
- Keep the look big, light and plain. Do not add decoration that makes it busier.

## Data and privacy

- No secrets, keys, tokens or passwords in the repository, ever.
- Recipes and the shopping list stay in the browser (localStorage or similar). No accounts, no sign-in.
- No third-party storage, analytics, trackers or online services. Nothing leaves the phone except a file the owner exports by hand.
- Export and Import use a plain file the owner saves and loads.

## Process

- The workflow in `.github/workflows/check.yml` runs `npm run check` on pushes to `main` and on pull requests. It does not deploy. Publishing is done by the PC's Publish, never by an agent or a workflow added without the owner's go-ahead.
- Every automated test that proves a milestone check is written with its name as literal text in its test file (never built from data or in a loop) and runs through `npm test`. Map it in `.ai-dev-assistant/milestones/<id>.json`; never record run results by hand.
- Anything people see (look or words), paid services, deleting data that cannot be restored, releases and deployments, and new secrets or access need the owner's go-ahead first.
