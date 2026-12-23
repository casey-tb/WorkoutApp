# Third Set

A workout tracker that runs as an iPhone home screen web app. It works offline and keeps everything on the phone. Early days: see [the plan](docs/PLAN.md) and [the design](docs/DESIGN.md).

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

`npm test` runs the logic and storage tests, then builds the app and tests that build in Chromium at iPhone size. `npm run test:unit` is the quick half. The first time, run `npx playwright install chromium`.

Anything merged to `main` is tested, then published to GitHub Pages.
