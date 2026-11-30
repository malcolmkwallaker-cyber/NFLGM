# Turnaround economy balance

## Scope

This batch covers backlog items #21 and #24 for newly created Historic Turnaround files. It does not reprice serialized saves, change stored commitments or dead money, or change the scoring formula. It does not tune game outcomes (#23).

## 2010 Dallas financial model

The NFL Football Operations salary-cap history lists 2010 as `No Cap`. Run the Roster therefore uses a **simulated team budget**, not a historical NFL salary cap, for the 2010 Dallas Turnaround. The $225M figure is a gameplay target on the game's modeled dollar scale. It is a soft payroll target: the game permits spending beyond it and applies the existing owner consequence.

Source: <https://edge-operations.nfl.com/calendar-events/nfl-free-agency/nfl-salary-cap>

The deterministic seed `3062602313` fixture has:

- $181.0M committed and $10.2M modeled dead money at creation, leaving $33.8M (15.02%) against the $225M simulated budget.
- $200.7M committed and $14.1M room on arrival at camp after staff-selected offseason actions.
- $178.0M committed and $30.0M room after suggested camp cuts, with remaining depth needs at corner and safety.
- A modeled 90 OVR quarterback at $23.6M and an 84 OVR corner at $10.7M. Either fits the post-camp room; both do not. The premium move therefore competes with an observed roster need.

This corrects relative headroom, not merely denomination. The reported $108.7M on $322.0M was 33.76% room; the deterministic post-camp fixture is 13.33%.

## Contract assumptions

New compact Turnaround rosters use a deterministic modeled annual charge based on rating, position, age, and a modeled signing-year vintage. Position multipliers reflect gameplay scarcity. Players aged 22 or younger are treated as current-year signees; age 23 as prior-year signees; older players rotate across one- to three-year-old modeled vintages using stable roster order. These are not claims about real contracts or transaction dates.

The regression suite varies one input at a time at equal rating and also verifies that modeled rookie Dez Bryant costs less than equal-rated veteran Leonard Davis. Existing serialized player charges, limits, dead money, future dead money, and score calculation remain unchanged during profile migration.

## Outcome observation (#23, no tuning in this batch)

The official 2010 Dallas reference is 6–10 with a −42 point differential. The balance fixture intentionally does not force that historical result.

Source: <https://www.nfl.com/standings/division/2010/REG>

Twelve deterministic staff-selected simulations (seeds 201000–201011) produced 11–16 regular-season wins and +76 to +241 point differential. That confirms the adjacent difficulty report warrants a separate outcome-model pass across more scenarios. No rating, injury, schedule, or game-result tuning is included here.

## Version boundary

The Dallas scenario initial-state hash is advanced to `original-compact-dal-2010-v3-economy`, so a new date seed reflects the new economy. A saved season remains a complete snapshot and is not regenerated or repriced. The common Turnaround scoring formula and eligibility path are unchanged.
