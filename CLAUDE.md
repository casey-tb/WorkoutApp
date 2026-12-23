# Workout tracker

A workout tracker. Runs as a web app on GitHub Pages, installed to an iPhone home screen. No server and no accounts in v1, but built like a real app that could be shared later.

Read `docs/PLAN.md` before doing any work. It has the scope, data shapes, suggestion rules and build order. Read `docs/DESIGN.md` before touching anything visible. If a request conflicts with it, say so, and update the plan when a decision changes.

**Current phase: 2, logging.** Built, but not finished until the user does one real gym session on it and a backup restores everything. Phase 3 is a week of using it and fixing what annoys them. Don't start phase 4 before that. Update this line when the phase changes.

Commands: `npm run dev`, `npm test` (everything), `npm run test:unit` (logic, storage and backups, under a second), `npm run test:screens` (builds, then checks the built app in Chromium at iPhone size), `npm run icons` after editing `public/icon.svg`.

Where things are: `src/logic` is plain functions with no screen or storage code, `src/storage` is the only place that touches Dexie, `src/pages` is one file per screen, `src/ui` is shared pieces. `tests/unit/fixtures/format-1.json` is a made-up backup in the first format. Never edit it. A new format gets a new file, and the old one has to keep loading.

## Rules that matter here

- **Never lose a workout.** Save on every tap. Any change to stored data shapes needs a Dexie version bump, a migration, and a test that loads old data.
- **Offline first.** No feature may need a network connection.
- **Past workouts are copies.** Editing a routine must never change history.
- **This repo is public.** Never commit backup files, real workout data or personal details.
- **One hand, mid-set.** Tap targets are 44px or bigger, inputs are at least 16px (smaller makes iOS zoom in), and main actions sit in the bottom half of the screen.
- **Nothing personal in the code.** Routines, goals, units and look are set in the app. Ship sensible defaults.
- **One way in and out of storage.** Screens never call Dexie directly, so a server could be added later.
- **No new dependency** without saying why the plan's stack can't do it.

## Working with the user

- They can program but are new to Claude Code. Explain Claude-specific ideas briefly when they come up.
- Push back when an idea is bad. Don't agree just to agree.
- Write UI text in plain sentence case. No emoji, no gradients, no filler copy.
- Finish one build phase before starting the next.

## What we've learned

Read this before starting. When the user corrects you, states a preference, or you catch your own mistake, add or sharpen a line here in the same turn, then commit it. Keep it short: merge similar lines and delete ones that stop being true. This repo is public, so no personal details.

**How the user works**
- Reacts best to pictures. Show a mockup before describing a design at length.
- Likes mixing parts of different options, so show options that can be combined.
- Wants you to make the small calls yourself. Pick a sensible default, say what you picked, and keep moving. Save questions for things only they can decide.
- Wants plain talk and honest opinions.
- Wants every decision checked from two sides: a lifter in the middle of a hard session, and a senior developer who has to maintain it.
- Is fine with tools being installed when they help. Say what and why, and still ask before anything outside this project.

**Mistakes not to repeat**
- Offered three "different" designs that were one layout in different colors. Options have to differ in how they work. Settle layout first, then style.
- Asked for the user's routine, goals and app details as if they'd be hard-coded. If a user might want to change it, make it editable in the app and don't ask.
- Colored muscles by training day, which only works for push/pull/legs. Check every idea against full body, upper/lower and custom splits.
- Wrote `useEffect(() => someCall())`, which hands React the return value as a cleanup function. It blanked the app on every tab change. Always use braces in effects.
- Called the site live because the deploy job was green, but Pages was in "Deploy from a branch" mode and served the raw source over it, which shows as a blank white page. After a deploy, check that no "pages build and deployment" run exists or finished later. Pages source must be GitHub Actions.
- Designed screens around one tidy example (3 sets, reps under 10, 5 short tabs). Check every screen with too little and too much: no data, 1 set, 8 sets, 20 reps, long names, a dozen days.
- Checked that buttons fit but not the text beside them, so "kg" slid under a button on the small iPhone. Look at the screenshots even when the size test passes.
- Redirected from inside an effect on Edit routine, and it could pull people back after they'd left the page. Work out what to show from the address instead of rewriting it. A test that fails once in 30 runs is a real bug until proven otherwise: repeat it with `--repeat-each` and read what was on screen.
- Drew the app behind the iPhone clock (`black-translucent`), which iOS 26 blurs, and turned off the scroll bounce, which made short pages feel frozen. Chromium shows neither. Settings iOS reads when the app is added to the home screen can only change by re-adding it, which deletes its data, so get those right early and always say to back up first.
