# Design: Day colors

Black background, and every training day owns a color. Pictures of each screen are in `docs/design/`: [log](design/log.png), [progress](design/progress.png), [setup and edit](design/setup-and-edit.png). The numbers in them are samples.

## Rules

- **Color means training day.** The selected day tints its tab, finished sets, main button and rest bar. On Progress, a lift uses the color of the first day it appears in. Nothing else gets a day color.
- **Muscles are never colored by day.** Someone running full body or upper/lower trains chest on several days. Muscle bars are white when the goal is hit and grey when it isn't.
- **Color is never the only signal.** Done sets are filled, the next one is outlined, the rest are grey. Calendar days include the day's name.
- **Weight is the biggest thing in each row.** It has to be readable from the floor.
- White buttons are for actions that don't belong to a day, like setup and backup.

## Colors

| Use | Dark | Light |
|---|---|---|
| Background | `#000000` | `#ededf0` |
| Card | `#17181b` | `#ffffff` |
| Sheet | `#1f2024` | `#ffffff` |
| Text | `#ffffff` | `#121214` |
| Quiet text | `#a6a9b0` | `#5c5e66` |
| Idle button | `#2a2b30`, text `#d5d7dc` | `#e4e5e9`, text `#3c3e45` |

| Day color | Fill, both modes | As text in light mode |
|---|---|---|
| Coral | `#ff7a6b` | `#b8321f` |
| Blue | `#5aa9ff` | `#1560b3` |
| Green | `#4fd38a` | `#17713f` |
| Yellow | `#ffc24b` | `#825800` |
| Purple | `#c79bff` | `#7439b8` |
| Pink | `#ff8fc7` | `#a8246c` |
| Teal | `#4fd0d6` | `#0f6b70` |

Text on a day color is `#1a0b08`. In dark mode the fill color doubles as the text color. Every pair here has at least 4.5:1 contrast, so keep that when adding a color.

New days take the next unused color. After seven days, colors repeat. The user can change any of them in Edit routine.

## Type

Onest (open license), bundled with the app so it works offline. Don't load it from Google.

| Use | Size and weight |
|---|---|
| Page title | 32, 800 |
| Weight in a row | 30, 800 |
| Weight and reps in the fix sheet | 54, 800 |
| Section title | 20, 700 |
| Body and buttons | 16 to 17, 500 to 700 |
| Exercise name | 15, 600 |
| Last time | 13, 400. Nothing goes smaller |

Use fixed-width digits only for the running timer, so it doesn't wobble.

## Shapes

- Set buttons: 48px circles, 6px apart
- Main buttons and the rest bar: 52 to 60px tall, fully rounded
- Cards: 18px corners, 6px apart, 8px from the screen edge
- Fix sheet: slides up, 28px top corners

## Icon

Black square, three circles in a row: coral filled, blue filled, green outlined. Two sets done, one to go.
