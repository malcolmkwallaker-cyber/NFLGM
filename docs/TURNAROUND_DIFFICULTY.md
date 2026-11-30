# Turnaround difficulty calibration

## Boundary

This is the isolated backlog #23 pass on top of the #21/#24 economy fixture. It changes only newly created Historic Turnaround runs. Existing saves do not receive a difficulty flag or a new strength adjustment and keep their stored `historic-turnaround-v2-original-rosters` ranked rules identity.

New runs use `historic-turnaround-v3-calibrated-difficulty`. The rules version separates new deterministic boards from prior results while retaining each published scenario snapshot hash so v2 challenge links reproduce their original seed.

The link decoder continues to accept the published `historic-turnaround-v2-original-rosters` contract and recreates that version without the difficulty adjustment. Unknown rules remain rejected. Local scores use date, scenario, seed and rules as one board key, so v2 and v3 results never rank together.

## Policies measured

Each scenario uses the same twelve seeds, `201000` through `201011`.

- Passive: first staff options, no free-agent additions, rejected preseason trades, suggested legal camp cuts, and the first weekly option.
- Deliberate: staff-selected offseason actions, need-aware draft/camp handling, aggressive Week 1 identity, preserving the deadline player, protecting injured players, and weekly offense/defense focus chosen from the matchup ratings.

These are deterministic comparison policies, not an automation feature exposed to players.

## Before calibration

The staff-selected Dallas baseline ranged from 11 to 16 wins and averaged 13.5 against a ten-win target. Houston averaged 11.8 against eight, Philadelphia 12.5 against eleven, and Denver 11.2 against ten. This made several targets incidental to starting roster strength.

## Calibrated cohort

Each cell is `minimum / mean / maximum / target hits out of 12`.

| Scenario | Target | Passive | Deliberate |
|---|---:|---:|---:|
| 2008 Detroit | 6 | 1 / 6.3 / 10 / 9 | 2 / 7.4 / 12 / 10 |
| 2017 Cleveland | 6 | 2 / 6.4 / 12 / 8 | 2 / 7.8 / 14 / 10 |
| 2019 Cleveland | 10 | 7 / 10.0 / 13 / 8 | 8 / 11.4 / 14 / 10 |
| 1976 Tampa Bay | 4 | 1 / 3.9 / 8 / 7 | 2 / 5.6 / 10 / 9 |
| 2011 Philadelphia | 11 | 9 / 11.8 / 15 / 8 | 10 / 12.6 / 16 / 10 |
| 2010 Dallas | 10 | 7 / 10.0 / 12 / 7 | 7 / 10.6 / 12 / 9 |
| 2022 Denver | 10 | 6 / 10.3 / 12 / 8 | 9 / 11.1 / 13 / 10 |
| 2013 Houston | 8 | 6 / 8.6 / 13 / 7 | 7 / 9.0 / 13 / 8 |

Dallas deliberate runs still miss the target in three of twelve seeds and range from seven to twelve wins, so ten wins is not predetermined. Deliberate target-hit rates exceed passive rates in every scenario without applying one global penalty to all rosters.

## Model choice

The compact featured rosters omit injuries and depth that affected the real clubs. New runs therefore apply a scenario-calibrated rating adjustment to the featured team after roster, staff, chemistry and weekly decisions are evaluated. The values are gameplay calibration inputs, not claims about historical player ability. Opponent ratings, schedules, score formula, saved results and old rules versions are unchanged.
