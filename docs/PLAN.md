# Workout tracker: the plan

Status: phase 1 is done. Phase 2 is built and waiting on a real gym session. How it looks is in [DESIGN.md](DESIGN.md).

## Goal

Open the app at the gym, see today's workout with last time's numbers and a target, log each set in one or two taps, and be able to answer "am I getting stronger?" in under ten seconds.

If a feature doesn't help with logging faster or seeing progress, it doesn't go in v1.

## Who it's for

One lifter to start, but built like a real app that anyone could pick up. It runs as a web page on GitHub Pages, added to an iPhone home screen. It has to work with zero signal, one hand, and sweaty thumbs.

**Nothing personal is built into the code.** Splits, exercises, goals, units and colors are all set inside the app. If a stranger opened the link, it should make sense to them with no explanation.

## Layout

Two pages, switched by two tabs at the bottom.

**Log** is for doing the workout. The whole day is on one screen: each exercise shows today's weight, what you did last time, and whether the weight went up. Tap a set box to log it as shown, tap it again to fix it. No charts here. Tabs at the top switch between days, and "Edit" changes the routine.

Exercises with up to 3 sets show the boxes beside the name. With 4 or more, the boxes move to their own row and wrap. The day tabs scroll sideways when there are too many to fit.

**Progress** is for looking back. One scrolling page: lifts with small charts, hard sets per muscle, a calendar of days trained, records, and cardio. Tap a lift for its full chart and sessions. Tap a calendar day to see or fix that workout. Settings and backup live here too.

There's no finish button. Sets save as you tap them, and a workout closes itself after four hours without a new set. Nothing has to run for that to happen. The app works it out from the time of the last set.

**Details that matter under the bar**

- Dumbbell and single-arm weights say "each", so 60 never means two 30s
- Each exercise can hold a short note, like a seat height or pin number, shown right on the Log page
- Boxes are filled in with last time's reps. On a new weight they start at the bottom of the rep range, then follow what you got on the set before
- Tapping a barbell weight shows which plates go on each side
- Weight steps are set per exercise. Going from 20 to 25 on lateral raises is a 25% jump, so small lifts need small steps or more reps first
- The first time you do an exercise, tapping a box asks for the weight. After that it's one tap
- Swapping an exercise partway through keeps the sets you did. They show under "Also today"
- The boxes are for working sets. Warm-ups don't get logged
- Color is never the only signal. Done, next and not done also differ in fill or outline

## What v1 does

1. **First run.** Pick a starter split (push/pull/legs, upper/lower, full body, body part) or build your own, and pick pounds or kilograms. That's the whole setup. Everything else has a default.
2. **Routine.** Add, rename, reorder and delete days and exercises any time. Each exercise has its own sets, rep range, weight step and rest time. Removing something can be undone. Changing a routine never changes past workouts.
3. **Today.** Opens on the next day in the rotation. It follows order, not weekdays, so missing Tuesday doesn't break anything. You can always pick a different day.
4. **Logging.** Weight and reps come pre-filled. Tap to confirm a set, adjust if it went differently. Every tap saves immediately, so closing the app mid-workout loses nothing.
5. **Weight suggestions.** Rules below.
6. **Rest timer.** Starts when you log a set.
7. **Cardio.** Pick a type, enter time, distance optional. Pace is worked out for you.
8. **Bodyweight exercises.** Same as any other exercise. Weight means "added weight" and can be 0.
9. **Progress.** Three views: strength per lift, hard sets per muscle per week, days trained per week.
10. **History.** Every past workout, viewable and editable.
11. **Exercise list.** Searchable, comes pre-loaded, and you can add your own.
12. **Backup and restore.** One tap makes a file you save to iCloud Drive. The app reminds you when it's been a while.
13. **Settings.** Goals, units, default rest, and dark, light or match phone. Dark is the default. Day colors are picked in Edit routine, from a set checked for readability.

## What v1 doesn't do

Accounts, cloud sync, social feed, progress photos, AI coaching, Apple Watch, calorie tracking. Good later candidates: supersets, plate calculator settings, CSV export, bodyweight log.

## How moving up works

When you finish an exercise, a "Move up next time" checkbox appears under it. The app checks it for you when you've earned it, and you can always change it. If it's checked, next time's weight is already raised when you open the Log page.

Every exercise in a routine has a rep range, like 6 to 8.

| What happened last time | What the app suggests |
|---|---|
| Hit the top of the range on every set | Checks "Move up" for you. One step is 5 lb by default, set per exercise |
| Landed inside the range | Leaves it unchecked. Same weight, try to beat your reps |
| Fell below the range on any set, two sessions in a row | Drop about 10% and build back up |

This is called double progression. It's a suggestion and never blocks what you type.

## How progress is measured

- **Strength:** estimated one-rep max from your best set, using the Epley formula: `weight × (1 + reps / 30)`. It lets you compare 185 × 8 with 200 × 4. It gets unreliable at high reps, so sets over 12 reps don't count toward it. Bodyweight exercises with no added weight track best reps instead.
- **Volume:** hard sets per muscle per week. A set counts 1 for the main muscle and 0.5 for helper muscles. Warm-ups don't count. The default goal is 10 per muscle and you can change it.
- **Consistency:** days trained per week against a goal you set.

## Known limits, and what we do about them

| Limit | Why | Plan |
|---|---|---|
| Rest timer can't alert you when the phone is locked | iOS pauses web apps in the background, and web pages can't vibrate an iPhone. Alerts would need a server | Keep the screen awake during a workout. Store the timer's end time so it's correct when you come back |
| Deleting the home screen icon deletes the data | Data lives inside the installed app | Backups, reminders, and a clear warning in the app |
| iOS 26 and later blur anything drawn near the clock | The app used to be drawn behind it. iOS reads that setting only when the app is added to the home screen | The app now starts below the clock. Older installs get extra space at the top until they're re-added |
| Safari and the home screen app don't share data | iOS treats them as two separate apps | The page in Safari only shows "add me to your home screen", so nothing gets logged in the wrong place |
| Safari can clear website data | Mostly affects sites that aren't installed | Install it, ask iOS for persistent storage, and back up anyway |
| Other projects on the same github.io address share browser storage | Storage is split by domain, not by folder | Use a unique database name and never clear storage broadly |

The repo is public. The code is visible to anyone, but workout data stays on the phone. Backup files must never be committed.

## Tech

| Piece | Choice | Why |
|---|---|---|
| Language | TypeScript | Catches bad data shapes before they reach the phone |
| UI | React + Vite | Most documentation and examples of any option, and useful to know |
| Storage | IndexedDB through Dexie | The browser's built-in database. Dexie makes it bearable and handles upgrades between versions |
| Offline | vite-plugin-pwa | Caches the app on the phone. Updates download in the background and apply after the app is fully closed, never mid-workout |
| Charts | Hand-written SVG | Three simple charts don't justify a library |
| Tests | Vitest for the math, Playwright for the screens | Suggestions and backups are where bugs would hurt |
| Hosting | GitHub Actions to GitHub Pages | Merge to main and it's live |
| Exercises | [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | 678 strength exercises from it, tagged by muscle and equipment, with everyday names for the common ones. `scripts/make-library.mjs` builds the list. The text is public domain. The photos aren't clearly licensed, so we don't use them |

Security basics: no third-party scripts, a content security policy, deploy permissions limited to what Pages needs, and imported backup files checked before anything is overwritten.

## Data

- **Exercise:** name, main muscle, helper muscles, equipment, type (weight, bodyweight, cardio), whether weight is per hand, weight step, note
- **Routine:** ordered days, each with a name, a color and ordered exercises, and per exercise a set count, rep range and rest time
- **Workout:** date, start and end, the day's id, name and color, and the exercises and sets as they were done, plus whether each exercise was marked to move up. It's a copy, not a link to the routine, which is why editing a split can't rewrite history. The calendar uses the day's current color if the day still exists, and the saved one if it was deleted
- **Settings:** units, weekly goals, default rest, theme, last backup date
- Weights are stored with the unit they were entered in, so switching between lb and kg never rounds old numbers

## If this gets shared later

Sharing the link already works without a database. Everyone who installs it gets their own copy, with their own data on their own phone.

A database is only needed for seeing the same data on several devices, recovering it after losing a phone, or anything social. These choices keep that door open without building it now:

- All saving and loading goes through one part of the code. Screens never touch the database directly, so adding a server later means changing one place
- Every record has a random unique ID, a created time and an updated time
- Deleted records are marked as deleted, not erased, so other devices could find out about it
- Colors and sizes are defined once and reused, so themes don't need a redesign

If accounts happen, the likely route is Supabase (hosted Postgres with logins), with rules in the database that stop anyone reading someone else's rows. The app would still work offline first. At that point we'd be holding other people's data, so logins, deletion requests and a privacy page come with it. That's its own project, after v1 is solid.

## Build order

Each phase ends with something usable on the phone.

1. **Skeleton.** Empty app live on GitHub Pages. *Done when:* it installs on the iPhone and opens in airplane mode.
2. **Logging.** First run, routine editing, custom exercises, today, sets, rest timer, moving up, saving, backup and restore. *Done when:* you do one real gym session on it, and a backup restores everything.
3. **Use it for a week.** Fix whatever annoys you before adding more. Things to watch for: whether swapping needs a "just today" choice (now a swap changes the routine until you swap back), and whether planks and other timed holds need seconds instead of reps.
4. **Progress.** The "drop 10%" suggestion, three progress views, history editing. *Done when:* you can answer "am I getting stronger at bench?" in under ten seconds.
5. **Finish.** Cardio (gets its own tab on the Log page), themes, empty screens, polish. Check on a real iPhone how the strip behind the clock looks in light mode.

Backup ships in phase 2, before there's any data worth losing.

## Open questions

None that block building. The working name is **Third Set**, which matches the icon: two sets done, one to go. A quick search found no workout app using it. Search properly before sharing this widely. ("Overload" was the first idea, but several App Store workout apps already use it.)
