# Workout tracker

A personal workout tracker. Runs as a web app on GitHub Pages, installed to an iPhone home screen. One user, no server, no accounts.

Read `docs/PLAN.md` before doing any work. It has the scope, data shapes, suggestion rules and build order. If a request conflicts with it, say so, and update the plan when a decision changes.

**Current phase: planning.** Don't write app code until the user says to start building. Update this line when the phase changes.

## Rules that matter here

- **Never lose a workout.** Save on every tap. Any change to stored data shapes needs a Dexie version bump, a migration, and a test that loads old data.
- **Offline first.** No feature may need a network connection.
- **Past workouts are copies.** Editing a routine must never change history.
- **This repo is public.** Never commit backup files, real workout data or personal details.
- **One hand, mid-set.** Tap targets are 44px or bigger, inputs are at least 16px (smaller makes iOS zoom in), and main actions sit in the bottom half of the screen.
- **No new dependency** without saying why the plan's stack can't do it.

## Working with the user

- They can program but are new to Claude Code. Explain Claude-specific ideas briefly when they come up.
- Push back when an idea is bad. Don't agree just to agree.
- Write UI text in plain sentence case. No emoji, no gradients, no filler copy.
- Finish one build phase before starting the next.
