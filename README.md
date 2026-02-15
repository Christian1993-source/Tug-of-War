# Mr. Mercado Tug of War STEM

Single-page app (one `index.html`) for GitHub Pages.

## Quick Use
1. Open the game screen directly.
2. Click `Teacher Admin`.
3. Set global fields and `Number of groups`.
4. In `Group Builder`, create each group, set the group name, and paste that group's questions.
5. Click `Save / Apply`.
6. Click `Back to Game`.
7. Click `Start Game`.

## Defaults
- Number of groups: `15`
- Questions per group: `15`
- Win steps: `5`
- Question timer: `15s`
- Class timer: `45 min`

## Gameplay
- Team Blue (left) and Team Red (right) answer simultaneously.
- Evaluation waits until both teams have answered.
- Rope moves one step only when one team is correct and the other is incorrect.
- Auto-advance to the next question after each evaluation.
- First team to 5 rope steps wins the current group and earns 1 overall point.
- Fireworks appear for the winning team.
- Group transition is automatic (Group 1 -> Group 2 -> ...).
- Each team panel shows response time after answering.
- Top bar `Team 1 / Team 2` shows overall group points.
- Bottom bar shows current group step progress.

## Question Paste Format
- MCQ: mark correct option with `*`.
- Fill blank / short text: use `Answer:`.
- Numeric: use `Answer:` and optional `Tolerance:` (`5%` or `0.2`).
- Separate blocks with a blank line.

## Persistence and Backup
- Preset, groups, question banks, and live match state are stored in `localStorage`.
- Import/Export JSON is available inside Teacher Admin.
