# Workout tracker: the plan

Status: planning. No app code until the open questions at the bottom are answered.

## Goal

Open the app at the gym, see today's workout with last time's numbers and a target, log each set in one or two taps, and be able to answer "am I getting stronger?" in under ten seconds.

If a feature doesn't help with logging faster or seeing progress, it doesn't go in v1.

## Who it's for

One lifter, one iPhone. It runs as a web page on GitHub Pages, added to the home screen. It has to work with zero signal, one hand, and sweaty thumbs.

## Layout

Two pages, switched by two tabs at the bottom.

**Log** is for doing the workout. The whole day is on one screen: each exercise shows today's weight, what you did last time, and whether the weight went up. Tap a set box to log it as shown, tap it again to fix it. No charts here. Tabs at the top switch between days and cardio, and "Edit" changes the routine.

**Progress** is for looking back. One scrolling page: lifts with small charts, hard sets per muscle, a calendar of days trained, records, and cardio. Tap a lift for its full chart and sessions. Tap a calendar day to see or fix that workout. Settings and backup live here too.

There's no finish button. Sets save as you tap them, and a workout closes itself after a few hours without a new set.

## What v1 does

1. **Routine.** Build a split out of days (Push, Pull, Legs, whatever). Rename, reorder, swap exercises any time. Changing a routine never changes past workouts.
2. **Today.** Opens on the next day in the rotation. It follows order, not weekdays, so missing Tuesday doesn't break anything. You can always pick a different day.
3. **Logging.** Weight and reps come pre-filled. Tap to confirm a set, adjust if it went differently. Every tap saves immediately, so closing the app mid-workout loses nothing.
4. **Weight suggestions.** Rules below.
5. **Rest timer.** Starts when you log a set.
6. **Cardio.** Pick a type, enter time, distance optional. Pace is worked out for you.
7. **Bodyweight exercises.** Same as any other exercise. Weight means "added weight" and can be 0.
8. **Progress.** Three views: strength per lift, hard sets per muscle per week, days trained per week.
9. **History.** Every past workout, viewable and editable.
10. **Exercise list.** Searchable, comes pre-loaded, and you can add your own.
11. **Backup and restore.** One tap makes a file you save to iCloud Drive. The app reminds you when it's been a while.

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
| Offline | vite-plugin-pwa | Caches the app on the phone. Updates apply at launch, never mid-workout |
| Charts | Hand-written SVG | Three simple charts don't justify a library |
| Tests | Vitest for the math, Playwright for the screens | Suggestions and backups are where bugs would hurt |
| Hosting | GitHub Actions to GitHub Pages | Merge to main and it's live |
| Exercises | [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | 897 exercises tagged by muscle and equipment. The text is public domain. The photos aren't clearly licensed, so we don't use them |

Security basics: no third-party scripts, a content security policy, deploy permissions limited to what Pages needs, and imported backup files checked before anything is overwritten.

## Data

- **Exercise:** name, main muscle, helper muscles, equipment, type (weight, bodyweight, cardio), weight step
- **Routine:** ordered days, each with ordered exercises, set count, rep range, rest time
- **Workout:** date, start and end, day name, and the exercises and sets as they were done, plus whether each exercise was marked to move up. It's a copy, not a link to the routine, which is why editing a split can't rewrite history
- **Settings:** units, weekly goals, last backup date
- Every record has a unique ID and an updated time, so sync could be added later

## Build order

Each phase ends with something usable on the phone.

1. **Skeleton.** Empty app live on GitHub Pages. *Done when:* it installs on the iPhone and opens in airplane mode.
2. **Logging.** Routines, today, sets, rest timer, saving, backup and restore. *Done when:* you do one real gym session on it, and a backup restores everything.
3. **Use it for a week.** Fix whatever annoys you before adding more.
4. **Progress.** Suggestions, three progress views, history editing. *Done when:* you can answer "am I getting stronger at bench?" in under ten seconds.
5. **Finish.** Cardio, custom exercises, empty screens, app icon, polish.

Backup ships in phase 2, before there's any data worth losing.

## Open questions

1. Colors and style. The layout is settled (see above). The first three looks (Plates, Logbook, Scoreboard) didn't land.
2. What's your current routine? Days, exercises, rough sets and reps.
3. How many days a week are you aiming for?
4. Pounds, right? (Assumed yes.)
5. What's it called? The name goes under the icon, so about 12 characters or less.
