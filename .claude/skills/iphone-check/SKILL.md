---
name: iphone-check
description: Run the app at iPhone size, take screenshots, and check layout, tap targets and offline use. Use after any visual change or when asked how the app looks on a phone.
---

# iPhone check

1. Build and serve the production version (`npm run build`, then `npm run preview` in the background). The dev server doesn't behave the same offline.
2. Write a short Playwright script in a temp folder, not the repo. Use `devices['iPhone 15']` for the screen size, launched with Chromium.
3. Load realistic data: a few weeks of workouts, a long exercise name, and a three-digit weight. Also check the empty first-run state.
4. Screenshot each changed screen and look at the images. Check for clipped text, overlaps, and content hidden behind the bottom bar.
5. Measure buttons, links and inputs. Flag anything under 44px, and inputs with text under 16px.
6. Go offline with `context.setOffline(true)`, reload, and confirm the app opens with its data.
7. Stop the server you started.

## What this can't tell you

This is Chromium at iPhone size, not Safari. It can't check installing to the home screen, the notch, keeping the screen awake, the share sheet, or whether iOS keeps the data. When a change touches one of those, give the user a short list to try on their phone and don't call it verified.
