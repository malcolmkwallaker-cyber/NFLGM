# NFLGM career-mode audit

## 2026-12-03 Seattle Career report

Source: [Dec. 3 QA report](https://docs.google.com/document/d/1tjHvzgBlJPjWsiJXTK4ig8wytk6Bp17_GY8jES_aSps/edit), Drive ID `1tjHvzgBlJPjWsiJXTK4ig8wytk6Bp17_GY8jES_aSps`. The 9:24 a.m. CT manual playtest used live `62fa8a6`. This pass used synthetic fixtures, preserving the reported 2061 Career and its Daily streak.

| Finding | Disposition |
| --- | --- |
| Safe cuts at 22 and 33 players | A 22-player, cap-legal Seattle fixture returned zero cuts. A 33-player fixture with four protected extras returned six cuts including a $43.7M OL, $16.1M in dead money, and 27 kept. The latter is a partial plan, even though it preserves the camp depth floors. The UI now explains the no-op and will only preselect a complete valid plan. A variant with one additional eligible CB returned seven cuts and 26 kept. Planner ordering, protected players, cap math, and manual choices are unchanged. The report's exact roster and a minimum-dead-money optimum among multiple valid plans remain unverified. |
| Camp OL/CB targets and roster range | The 22-player fixture showed general OL 2/4 with no CB warning versus camp OL 2/3 and CB 2/3. Camp now uses its existing recommended targets consistently, with the hard rules stated separately: keep 22–26, keep a QB, and meet the hard cap in hard-cap runs. General needs used outside camp remain unchanged. |
| Best call versus the Week 9 choice | A deterministic Career recorded `Ask for patience` at Week 9 while the highest-rated receipt was the separately recorded offseason owner meeting. The recap now labels that scope explicitly. Selection, grading, and prior saved text are unchanged. |
| Extension and later draft picks | A seeded extension card showed $80.0M → $75.0M for the current charge and $5.0M more room, then applied $17.9M → $22.9M room. Current copy already describes the immediate replacement. Seattle seed `3868239877` advanced from pick 23 to its unfilled pick 55 after running intervening CPU picks. Staff still auto-picks later rounds under the existing policy. The camp draft class now displays the stored position when available. |
| Repeated or unverified findings | Free-agency depth warning and footer build link are already in local `236a625`. The current rollover line remains. Unused room, manual over-cap picks, the staff need weighting, later cap/contract design, and broader copy leads stay separate. The report did not retest the homepage flash or a genuinely over-cap manual draft pick. |

Local production-output `/play/` smoke at 390 and 1365 pixels verified the 22-player no-cut state, 33-player blocked suggestion with zero choices preselected, and the solvable variant with seven keyboard-selected cuts, confirm/cancel and reload. The position label for a round-four staff pick rendered in camp. No production save or Daily result was used.

## 2026-12-02 Seattle Career report

Source: [Dec. 2 QA report](https://docs.google.com/document/d/1nxx6ycGeSBZwZX0NDHKihB5Irkbcx9hggfNIG-KPszA/edit), Drive ID `1nxx6ycGeSBZwZX0NDHKihB5Irkbcx9hggfNIG-KPszA`. The 9:19 a.m. CT run used older build `db660ce`. Local review used main `62fa8a6` after PR #44.

| Report | Disposition |
| --- | --- |
| Camp row dead money, unclear disabled action, cap rollover, singular signing and recap practice wording | Already covered by PR #44. The top cap line describes the current ledger while the camp panel shows the projection for unconfirmed cuts. Camp confirmation and reload behavior remain intact. |
| Closing free agency with positions short | Confirmed the exit lacked a consolidated advisory. The final wave now shows the same recommended depth targets as camp before the player closes the market. Existing choices and eligibility are preserved. |
| Staff drafted away from thin positions | The existing draft adds a modest ranking bonus for needs, then takes the highest affordable result. Later picks were already automatic. Clarified both behaviors in the handoff dialog. The exact 2060 board was unavailable and priority weights are unchanged. |
| Best-call quote and roster count | Recap selects its highest-scored log from the entire season, including the offseason owner meeting. This quote cannot be attributed to the Week 9 call from the report alone. The displayed roster count reads the live roster, and street signings are unavailable at 26. Exact receipt and roster identities need the historical save or a fresh reproduction. |
| Punctuation, stale readiness wording and Prime Cut injury reaction | Removed the extra stop-label punctuation, split the reported score headline into two sentences, and clarified late-season readiness. Fixed Prime Cut's play/rest branch, which checked for a tag the real play choice never emits. |
| Owner-meter ceiling | The Owner meter already explains why confidence stops at 96. This remains a discoverability lead for the action cards. |
| Homepage flash and privacy-link misclick | The static intro is replaced on hydration, so the visual change is plausible from the route code. The reported misclick and its cause were not reproduced. Keep an isolated throttled-navigation repro before changing the home layout. |
| Footer build string and changelog freshness | Footer now links the same configured build SHA as the changelog. A dated changelog entry per release is a separate editorial workflow. |
| Recurring minimum-dead-money suggestions | The fixture's manual set may be feasible while violating protections applied to suggestions. A budget/optimizer change needs the exact protected roster and cap state. Keep open. |
| Post-deadline unused cap and manual over-cap draft | The market-closed trade warning and deliberate manual draft confirmation remain. Excess unused room alone does not show an accounting defect. The report did not retest a pick that exceeds room. |
| Trade reactions, kicker, retirement/rollover, freeze count and balance ideas | Keep the report's verified successes. Rookie cost and trade valuation ideas are separate design work. No new Daily play or existing save changes. |

## 2026-11-13 Daily #247 / Seattle Career report disposition

Source: [Google Doc 1Xc93Bw5OgwpFjlRKHmNPkjaf1Ck-huMPzuyPjiHhVwA](https://docs.google.com/document/d/1Xc93Bw5OgwpFjlRKHmNPkjaf1Ck-huMPzuyPjiHhVwA/edit) and matching Slack message 1794582993146079. These are one manual report against live footer build a45c689, covering the existing Seattle Career with seed 3868239877 through the 2042 offseason and Week 10, plus Daily #247. Production still predates the cumulative November 7–12 local candidate. This Friday review preserves the separately authorized graphics/sound and consent-gated GA4 scopes already integrated in local candidate a89e595; the QA report adds no tracking authority.

| Finding | Disposition |
| --- | --- |
| A $36.1M free agent still offers Review offers with only $11.9M of room | Negotiation review is intentionally available so terms and leverage remain inspectable, but the card did not disclose that none of its three listed structures fit. Hard-cap cards now show the exact shortfall against the cheapest listed structure and label the control Review terms · no offer fits. The engine still rejects an unaffordable submission, and opening or cancelling review does not consume the one offer. The wave-level warning now evaluates all three structures rather than assuming the asking-price structure is the cheapest. |
| Delgado's $32.6M retention ask later appears as a $43.7M open-market value | Confirmed unexplained but intended pricing stages. User-team retention asks receive the existing 5% incumbent discount. A player allowed to reach the open market can receive the existing scarcity premium before CPU placement. The retention screen now explains that distinction; no ask, contract, or allocation formula changed. |
| Old Jaxson Frost acquired-pick provenance lacks draft-year context | New picks already store Acquired for YEAR draft. A presentation fallback now expands legacy Acquired notes in the current pick header, completed draft log, and camp class list without rewriting saved pick data. Pick ownership, year, order, and compensation are unchanged. |
| Roster and the division shows only the highest-rated subset without saying so | Confirmed disclosure gap. The compact panel intentionally shows 18 players. It now states the displayed and total counts, identifies the visible-grade ordering, and links to the complete Stats and contracts view. No roster, rating, or sorting mechanic changed. |
| Sitting an injured star applies fans −2 despite the protective rationale | The existing tradeoff is intentional: fans react to losing a star while the locker room rewards protection. Both injury choices now state their actual requested owner/fan/locker effects and the reinjury-risk rationale before selection. Injury duration, aggravation odds, and meter values are unchanged. |
| Owner at 96 receives 0 of a requested positive change | Deduplicated against the queued meter-ceiling clarification. Previews name the 96 owner ceiling, while durable result copy records 0 applied and the requested amount. No meter change was made. |
| Repeated hard-cap, missing-kicker, and rookie-cut findings | Expected against old production and already covered by the cumulative queued fixes and regressions. They are not counted as new regressions or reimplemented here. |

Remote main remains a45c689fc7694c7b80dc529ef0e9bec08d14b124. Publication remains blocked pending verified Netlify credit/access availability; no speculative push, PR, preview, hook, or deployment was used to probe that state.

## 2026-11-12 Daily #246 / Seattle Career report disposition

Source: [Google Doc `1bVypDgOqwjzXuCBkHORLtkHcenxV1A9tiFy-2ayqDV4`](https://docs.google.com/document/d/1bVypDgOqwjzXuCBkHORLtkHcenxV1A9tiFy-2ayqDV4/edit). This is one manual production report against footer build `a45c689`, covering the existing Seattle Career with seed `3868239877` through the 2041 season and 2042 owner meeting, plus Daily #246. It confirms production still predates the cumulative November 7–11 local queue. Thursday work is local-only; no branch, preview, merge, hook, or deployment was created.

| Finding | Disposition |
| --- | --- |
| Career can draft and open the season over the hard cap | Reproduces the production defect already fixed locally in `fb98de49db99fec5005a1c4215620247f8bb9223`. The queued candidate rejects incoming-salary trades that create or worsen a deficit, includes rookie charges and cut dead money in camp projections, selects additional compliant cuts where possible, and refuses to open the season while room is negative. Existing saves are not rewritten. |
| Camp reports `K 0/1` but offers no kicker | Reproduces the production supply defect already fixed in the same queued commit. A kicker-free roster gets one deterministic, affordable modeled kicker on the outside market. Punting remains an explicit special-teams abstraction; no punter position or automatic signing was added. |
| Suggested cuts choose six of eight draftees | Reproduces the production valuation gap already fixed locally in `25a2f9747e5e17edb905f3818e45fbc6a8b7e36a`. Rounds 1–3 receive descending draft-capital protection and staff picks smaller protection, while hard-cap compliance, the roster floor, quarterback retention, and position depth still take precedence. The protection is intentionally not absolute when no compliant alternative exists. |
| Intentional free-agent spending and Poor-value/build-young explanation | Reported as passing on production. The existing mechanics and explanation remain unchanged. |
| Allen/Burrow rollover disappearance and one 9–8 champion | Unconfirmed lifecycle lead and single-run balance observation. The queued retirement explanation covers modeled players who actually retire, but no unsupported save-specific diagnosis or outcome rebalance was added without a fixture or deterministic reproduction. |

The separate AdSense-readiness work remains outside this candidate. The referenced commit `690bd3f` is not present in this checkout's object database or remote refs, and publication was explicitly withheld; nothing from it was merged. The graphics reference recording was resolved in Library, but two supported byte-materialization attempts (the second with explicit network access) both failed during download, so no frames were inspected and no visual substitute was invented. Graphics and sound therefore remain a separate, unimplemented workstream; sound also lacks an approved behavior/asset specification.

Release status: remote and production remain `a45c689fc7694c7b80dc529ef0e9bec08d14b124`. The cumulative QA candidate is local only. Netlify credit restoration remains unverifiable because available billing sessions require sign-in and the last verified production pause is still in force. Per the Thursday cadence and credit hold, no push or deployment was attempted.

## 2026-11-11 Daily #245 / Seattle Career report disposition

Source: [Google Doc `1A_JZkp1mvb3zSKQkcINUaZVVmq34Plbl3CvQ6Nmic0I`](https://docs.google.com/document/d/1A_JZkp1mvb3zSKQkcINUaZVVmq34Plbl3CvQ6Nmic0I/edit) and matching Slack message `1794410924127319`. These are one report against live footer build `a45c689`, covering the existing Seattle Career with seed `3868239877` from the 2040 offseason through a 12–5 championship and into the 2041 owner meeting, plus Daily #245. The repeated hard-cap, early-pick, and kicker observations were deduplicated against the cumulative November 7–10 local queue. Wednesday implementation commit `63404c56667151b23ebd57fce11242c3a5b8d61a` is ready locally but publication remains blocked pending verified Netlify credit availability.

| Finding | Disposition |
| --- | --- |
| Recap says `Roster value 2034` without defining the number | Confirmed label ambiguity. This is the sum of the current visible overall ratings for every player on the user roster; it is not dollars, a league rank, or a second grade. Recap now calls it `Roster rating total`, includes the player count, and states the calculation and limitations. The underlying ratings and grade remain unchanged. |
| Meter preview says `+3 applied (+4 requested; meter limit)` | Correct clamped arithmetic, unclear boundary. Pre-choice staff and trade previews now name the actual ceiling—owner and locker 96, fans 100—rather than the generic `meter limit`. Post-choice analytics already named the exact capped value. No meter mechanic changed. |
| Draft charges create a deficit and old production opens camp and the season over the hard cap | Expected on live `a45c689`; the November 7 local candidate already blocks an incoming-salary trade that creates or worsens a deficit, includes rookie charges and cut dead money in camp projections, recommends additional compliant cuts down to the existing floor, and refuses to open the season while negative. The cumulative hard-cap regressions pass; no gameplay penalty was added. |
| Round 2 and later rookies appear in suggested cuts; kicker remains absent | Deduplicated against queued fixes. Early rounds receive meaningful draft-capital protection, later staff picks receive smaller protection, and a missing-kicker roster receives a deterministic affordable modeled market option. Neither protection is absolute when hard-cap compliance has no other path; no punter system was added. |
| Fair build-young trade gives owner +4; broad economy observations | Existing explained brief reaction and balance proposals, not newly reproduced defects. No trade, cap-growth, owner, or grade balance changed. |

Final cumulative verification: all 157 Vitest tests passed with a 60-second timeout allowance for the long seeded simulations. The default parallel run passed 155 assertions but two long simulations timed out under executor load; both subsequently completed without assertion failures in the extended full run. ESLint passed; `tsc --noEmit` passed; and the 21-route static production export passed with the established temporary offline-font substitution. Isolated Chromium at 390×844 and 1280×900 verified the recap roster label, explanatory text, exact meter-ceiling preview, and responsive layout. No user or production save was touched.

Release status: remote and live remain `a45c689fc7694c7b80dc529ef0e9bec08d14b124`. Both available Netlify billing sessions require sign-in, so restored production credits cannot be verified; the last verified pause was November 7. Per the release constraint, nothing was pushed, merged, previewed, or deployed merely to test the pause. This cumulative queue remains pending budget availability and the next permitted Wednesday/Friday window.

## 2026-11-10 Daily #244 / Seattle Career report disposition

Source: [Google Doc `1IxmMOYdS5rDiq8ZbjNbY5H50T8WcImzlNZgncRT1Q6c`](https://docs.google.com/document/d/1IxmMOYdS5rDiq8ZbjNbY5H50T8WcImzlNZgncRT1Q6c/edit) and matching Slack message `1794324078246189`. These are one report against live footer build `a45c689`, covering the existing Seattle Career with seed `3868239877` from the 2039 owner meeting through a championship and into the 2040 owner meeting, plus Daily #244. Repeated November 7–9 observations were deduplicated against the cumulative local queue. Tuesday work is local-only; implementation commit `06637bf11c8074a27c45930b75f7d859ee03147e` is queued for the next authorized, credit-available release review.

| Finding | Disposition |
| --- | --- |
| Recap says `The one that stuck: Round 2: Beau Delgado, CB` after Delgado was cut in camp | Confirmed recap-selection defect. Best/worst decision selection now excludes a drafted player who is no longer on the active roster while preserving draft trades, non-player draft decisions, and picks who remain. A deterministic regression proves the cut player is excluded and the same decision becomes eligible when the player survives. Grades, draft outcomes, and roster state are unchanged. |
| An acquired Round 2 pick says `Acquired · Deadline trade of Roman Santana` without year context | Confirmed provenance ambiguity. The stored pick year now appears in acquired-pick notes, including featured and staff auto-picks: `Acquired for 2040 draft · …`. The year comes from existing pick data; ownership, order, compensation, and modeled season are unchanged. |
| The owner-meeting cap sheet shows only part of the roster without saying so | Confirmed disclosure gap. The cap sheet intentionally renders the eight highest-rated players for a compact decision view. It now states the displayed count and total roster count and links to `Stats & contracts` for the complete roster and contract outlook. No contract is hidden from the engine or omitted from cap math. |
| Owner/fan/locker reset and meter-ceiling changes lack reasons | Deduplicated against queued explanations. The local branch already shows the exact offseason reset formulas and applied-versus-requested changes at meter ceilings. No meter formula or duplicate copy changed. |
| The hard-cap deficit again survives trade, draft, camp, and season opening in production | Expected on live `a45c689`; the confirmed November 7 guards remain local and unshipped. The cumulative regression suite verifies trade acceptance, counteroffers, projected rookie charges, camp cuts, and season opening cannot cross or retain a hard-cap deficit. No additional penalty or balance change was added. |
| Suggested cuts include Round 2 and staff auto-picks | The queued November 8 protection reads the shared draft-pick provenance, including staff auto-picks. Rounds 1–3 receive descending protection and rounds 4–7 receive a smaller protection, while solvable hard-cap compliance, minimum roster size, quarterback retention, and position depth take precedence. It is intentionally not an absolute keep guarantee. |
| Broad unused cap, Poor-value/build-young reward, and cap-performance penalties | Existing balance proposals without a new arithmetic defect. No economy, trade, grade, or meter rebalance was made. |

Verification on the cumulative local tree: all 157 Vitest tests passed; ESLint passed; `tsc --noEmit` passed; and the 21-route static production export passed with the established temporary offline-font substitution. Isolated Chromium at 390×844 and 1280×900 verified the cap-sheet disclosure, accurate roster count, complete-roster link, and responsive layout. No user or production save was touched. Nothing was pushed, merged, previewed, or deployed.

## 2026-11-09 Daily #243 / Seattle Career report disposition

Source: [Google Doc `1kNYQ37tKKOexQ97KAj1I_XpxMjeyQvQDzeysZJhoEaM`](https://docs.google.com/document/d/1kNYQ37tKKOexQ97KAj1I_XpxMjeyQvQDzeysZJhoEaM/edit) and matching Slack message `1794239531326479`. These are one report against live footer build `a45c689`, covering the existing Seattle Career with seed `3868239877` from 2038 free agency through the championship and into the 2039 owner meeting. The report correctly treats the November 7–8 fixes as queued rather than live. Monday work is local-only; implementation commit `ccb8afea6f7270e084ae482c72b0d839cdfdb02f` remains queued with the prior local commits for the next authorized, credit-available release review.

| Finding | Disposition |
| --- | --- |
| Suggested-cut checkboxes initially appear blank even though selections are active | The controlled selection state, persistence, and checkbox behavior reproduced correctly: nine suggested selections rendered checked and survived reload. The native control was visually subtle, so selected rows now also have an explicit accent, border/background treatment, accessible `Cut …` label, and `Selected cut` text. Cut logic, suggested IDs, and save format are unchanged. |
| Cap room rises from $56.5M to $90.1M after a deadline trade without a later breakdown | Confirmed durable-explanation gap. The trade card already previewed the cap effect, but the accepted-trade ledger and result analytics did not retain it. They now record exact room before and after, the increase/decrease, and that the difference comes from the annual charges exchanged. Trade value, contracts, picks, cap math, and meter effects are unchanged. |
| A $30.5M counter cannot fit in $30.4M of room | Deduplicated against the queued November 7 fix. The engine correctly blocks the over-cap counter and the queued UI states the exact shortfall and tells the player to create room or walk away. No additional affordability or negotiation change was added. |
| Owner confidence resets 96 → 87 for 2039 without a reason | Deduplicated against the November 5 rollover explanation already present in this local queue. The ledger and new-year analytics show the unchanged formula: 70% prior confidence plus 30% baseline 66, then rounding and limits. No duplicate copy or meter change was added. |
| Large unused cap and owner +4 on a Poor build-young deadline trade | Existing balance/design proposals, not new arithmetic defects. The asset grade and owner-brief reaction remain separate and explained; no economy, trade, or meter rebalance was made. |
| Previously queued kicker, rookie-cut, signing-reaction, retirement, hard-cap, neutral-site, and Daily-result changes | Repeated or not freshly retested against production. They remain in the November 7–8 local queue and are not described as live. Daily #243 was already complete in the reporting browser, so this report adds no fresh-finish validation. |

Verification on the cumulative local tree: all 156 Vitest tests passed; ESLint passed; `tsc --noEmit` passed; and the 21-route static production export passed with the established temporary offline-font substitution. Isolated 390×844 Chromium advanced a fresh Career through camp, verified nine suggested cuts were visibly checked, explicitly labeled, and preserved after reload, and verified an accepted trade retained its cap-room explanation. No user or production save was touched. Nothing was pushed, merged, previewed, or deployed.

## 2026-11-08 Daily #242 / Seattle Career report disposition

Source: [Google Doc `1YsPdvYPOwOb6qzpSej_Sz6c7LLIyRDDHmqVvPDew9tE`](https://docs.google.com/document/d/1YsPdvYPOwOb6qzpSej_Sz6c7LLIyRDDHmqVvPDew9tE/edit) and matching Slack message `1794150559776559` plus reply `1794150563857059`. These are one report against live footer build `a45c689`, covering the existing Seattle Career with seed `3868239877` from 2035 Week 10 through the Super Bowl and the 2036 offseason through Week 1, plus Daily #242. The November 7 local fixes are not live and remain part of this cumulative local queue. Sunday work is local-only; implementation commit `25a2f9747e5e17edb905f3818e45fbc6a8b7e36a` is queued with `fb98de49db99fec5005a1c4215620247f8bb9223` for the next authorized, credit-available release review.

| Finding | Disposition |
| --- | --- |
| Josh Allen and Joe Burrow disappear at rollover and are absent from retention | Confirmed silent lifecycle explanation, not a truncated retention board. The retention board has no five-player limit. In the reported 2036 rollover, both modeled players reached the engine's existing retirement threshold after aging. Rollover now names every user-team modeled retirement in the durable ledger and new-year analytics and states that those players left the pool rather than entering free agency. Retirement age, ratings, contracts, and free-agent supply did not change. |
| Suggested cuts select the new draft class and can leave thin position groups | Confirmed missing draft-capital context. Suggested cuts already protect position minimums and recent signings but did not distinguish a new early pick from ordinary depth. Rounds 1–3 now receive descending keep value, with strong protection for the first two rounds; the hard-cap fallback also treats draft capital as a protection after position surplus and recent signings. The protection is not an absolute guarantee when a hard-cap team has no other path to the existing roster/cap floor. A deterministic draft/camp regression verifies early picks survive when alternatives exist and all position targets remain covered. |
| Missing-kicker Week 1 copy conflicts with the punting abstraction | Confirmed copy mismatch. A kicker-free roster still gets `Trust the defense and field position`, while its detail now describes the game's abstracted special-teams unit instead of implying that every missing specialist is excluded from the plan. The queued November 7 affordable modeled-kicker market fix remains intact; no punter position or automatic signing was added. |
| Hard-cap bypass | Not retested by this report. The confirmed November 7 trade, camp, counteroffer, and season-start guards remain queued in `fb98de49`; this pass adds an autonomous-simulation guard so the suggested action cannot accept an otherwise attractive trade that the hard cap would reject. The complete 20-year save/reload regression now passes that path. |
| Poor offseason trade applies owner −4 | Reported as matching its preview. No trade grade, owner reaction, or brief balance changed. |
| Free-agent signings move fans and locker without a reason | Confirmed explanation gap. Signing decisions and analytics now identify the actual modeled cause: star versus roster-addition fan reaction, veteran versus younger locker reaction, and any owner effect from a headline player or payroll-guide overage. The existing numeric effects are unchanged. |
| The Daily follow-up covers the result shortly after submission | Confirmed presentation problem. The five-second reading delay and one-time-per-result storage guard remain, but the promotion is now a dismissible inline panel below the explanation and share card rather than a modal over the result. It retains direct Single Season and Career links and does not repeat on reload. Mobile and desktop browser checks verified the explanation remains visible, dismissal works, the result persists, and the prompt does not repeat. |
| Super Bowl renders as `SEA at HOU` | Confirmed neutral-site labeling defect. Active and recorded Super Bowl matchups now use `vs` and `neutral site`; ordinary playoff rounds retain home/away `at` copy. Simulation, seeding, and scores are unchanged. |
| Add negotiation risk | Deferred as a new feature proposal. No injury, relationship, or negotiation-risk system was inferred from this report. |

The report's successful spending, free-agent room gate, dead-money rollover, and offseason trade preview were preserved. It did not cover Season, Historical, Turnaround, or the November 7 brief/counter/cap-meter/filter fixes, so those are not described as externally retested.

Verification on the final cumulative local tree: all 156 Vitest tests passed; ESLint passed; `tsc --noEmit` passed; and the 21-route production export passed with a temporary offline font substitution. The ordinary production build reached only the known restricted-network Google Fonts fetch and did not expose a source error. Isolated Chromium at 390×844 and 1280×900 verified the nonblocking Daily prompt, both mode links, dismissal, result persistence, and no reload repetition. No user or production save was touched. Nothing was pushed, merged, previewed, or deployed.

## 2026-11-07 Daily / Seattle Career report disposition

Source: [Google Doc `1rOhj7nSCOtxI_u_1ENGQj8ok0ZZt_mVVs9_INxTr7Xs`](https://docs.google.com/document/d/1rOhj7nSCOtxI_u_1ENGQj8ok0ZZt_mVVs9_INxTr7Xs/edit) and matching Slack message `1794064820124209` plus reply `1794064824552059`. These are one report against footer build `a45c689`, covering an existing Seattle Career with seed `3868239877` from 2034 Week 10 through 2035 Week 10. Findings were checked against exact remote source `a45c689fc7694c7b80dc529ef0e9bec08d14b124`. Saturday work is local-only; implementation commit `fb98de49db99fec5005a1c4215620247f8bb9223` is queued for the next authorized, credit-available release review.

| Finding | Disposition |
| --- | --- |
| A trade can take a hard-cap team from positive room to a deficit, and the deficit survives camp into the regular season | Confirmed hard-cap enforcement gaps. An incoming-salary trade is now rejected before either roster changes when it would create or worsen a hard-cap deficit. A cap-relief trade remains available to a team already over the cap. Camp now calculates rookie charges, selected-cut savings, and cut dead money together and refuses to open the season until room is nonnegative. Suggested cuts can select additional cap-clearing releases down to the existing 22-player floor while protecting the only quarterback, position depth where possible, and recent signings where alternatives exist. Existing saves are not rewritten. |
| A free-agent counter exceeds room and `Accept counter` appears to do nothing | The engine already rejected the counter, but the disabled UI gave no reason. It now states the exact shortfall and tells the player to walk away or create room; the state and explanation survive reload. Negotiation economics did not change. |
| Cap flexibility remains in the middle range while the team is over the hard cap | The numeric health formula is unchanged. The meter now explicitly says `Over the hard cap by …`, identifies the current dead-money amount, and says the deficit must be cleared before opening the season. Camp repeats the exact hold amount. |
| A roster with `K 0/1` sees no kicker in two outside-market waves | Confirmed supply gap. The generated market previously had no kicker position in its source cycle, so a team without one could be warned but offered no remedy. Such a roster now gets one affordable, deterministic, clearly modeled kicker on an outside-market board. Punting remains the documented special-teams abstraction; no punter position or automatic signing was added. |
| `Split the difference` leaves the build-young owner brief in place | Intended mechanics, unclear copy. The owner's stated brief remains the evaluation context while the GM chooses a balanced operating plan; the button now says that directly. The +2 owner effect and plan state are unchanged. |
| Week 17 owner 83 → 79 and Week 9 fan 100 → 99 lack explanations | Not reproduced in current source. Weekly results already write exact owner, fan, and locker before/after values and components to analytics and the durable ledger; desk decisions show applied versus requested changes at meter limits. No duplicate explanation or meter change was added. |
| The draft position filter remains set on the next pick | Confirmed modest interaction issue. A completed user pick now resets the position filter to `All`; prospect data, selection, sorting, and draft order are unchanged. |
| Poor-value deadline trade receives owner +4 under a build-young brief | Previously verified intentional separation: Good/Fair/Poor grades the asset return, while the owner's brief can reward moving a veteran for a pick. Current copy explains both. No trade or meter rebalance was made. |
| Passive cap room grows toward $200M | Broad economy/tuning proposal without a new arithmetic reproduction. No salary, cap-growth, free-agent, or owner formula was changed in this maintenance pass. |
| Daily answer commits on one click and a streak freeze can apply silently | Confirmation/undo is a feature proposal, not a confirmed regression. The scripted report supplied no deterministic freeze fixture, so no Daily behavior changed. |

Verification on the final local code: all 153 Vitest tests passed; ESLint passed; `tsc --noEmit` passed; and the 21-route production export passed with the repository's established offline Google-font mock. The ordinary build's only failure was the known restricted-network Google Fonts fetch, not a source compilation failure. Isolated headless Chromium at 390×844 and 1280×900 verified the blocked trade and reload, camp deficit/automatic cap-clearing cuts/reload, unaffordable counter/reload, and draft-filter reset. No user or production save was touched. Nothing was pushed, merged, previewed, or deployed.

## 2026-11-06 QA infrastructure report disposition

Source: Google Doc `1vwAscGSyg9TtUKa8GQPfLQ-ZO8KC2X3F23wkM6Pmajc`. The scheduled QA browser tunnel failed before gameplay coverage began, so this report supplies no new game-build, save, or interaction evidence and is not treated as an independent regression. No code change is inferred from the tunnel failure.

The repeated November 5 observations remain under their existing dispositions below: large unused cap is a broad balance lead without a reproduced arithmetic defect; a Poor asset grade can intentionally coexist with owner +4 under a build-young brief; restructure owner reactions vary with the stated owner brief; and the 2010 Dallas Turnaround roster already includes a kicker. None authorizes an economy, trade, meter, or specialist redesign in this release.

## 2026-11-05 Daily #239 / Seattle Career / 2010 Dallas Turnaround report disposition

Source: [Google Doc `1NH5M0qC8t3U1gxH7xjZs8V02fPNDrlc2FfuXiPfmrq0`](https://docs.google.com/document/d/1NH5M0qC8t3U1gxH7xjZs8V02fPNDrlc2FfuXiPfmrq0/edit) and matching Slack message `1793891641006439` plus reply `1793891645.211719`. These are one two-part report against footer build `d2b1f70`, covering an existing Seattle Career from 2033 Week 10 through 2034 Week 10, the 2010 Dallas Turnaround with seed `3062602313`, and Daily #239. The 9:14 AM post precedes the report's stated 9:45 AM coverage end, so observations were treated as leads and checked against exact source `d2b1f707bea5f5a37f02b89abbdb23c6ecde7967`. This Thursday pass is local-only pending the Friday release review.

| Finding | Disposition |
| --- | --- |
| Two legacy players share the name Felix Brooks, and a Cleveland trade card does not identify which one is offered | Confirmed presentation ambiguity. Existing saved identities remain unchanged, but trade, shopping, and contract-year offer cards now resolve the stable player ID and show position, current overall, and annual cap charge. A regression with CB and EDGE players sharing the exact name verifies that the EDGE offer is labeled correctly. |
| Owner 76 → 73, fans 98 → 90, and locker 95 → 90 at season rollover lack a complete explanation | Confirmed explanation gap, not a balance defect. The existing reset remains unchanged: owner is 70% prior value plus 30% baseline 66, fans are 80% prior plus 20% baseline 58, and locker is 85% prior plus 15% baseline 64, with existing rounding and limits. The new-year analytics and ledger now show all three formulas and values. |
| An unsigned Witherspoon still appears as expiring during outside-market waves, then leaves when free agency closes | Confirmed lifecycle-label gap. The engine deliberately keeps unsigned players available for final market allocation until the market closes, then removes or assigns them. During outside waves the roster now says `Unsigned · on market until free agency closes` instead of implying another retention decision is available. Save and roster lifecycle behavior did not change. |
| 2010 Dallas offers `Trust the defense and the kicker` | Not a defect. The sourced compact roster contains kicker David Buehler, and the shared Week 1 decision already switches to field-position copy when a roster actually lacks a kicker. An exact scenario regression preserves this distinction; no punter or automatic specialist system was added. |
| Draft/camp/cap screens make scout and actual grades difficult to distinguish | Confirmed labeling ambiguity. Draft displays now identify the scout grade, camp labels the revealed actual grade beside the scout grade, and later phases label the current grade beside the original draft-scout grade. Ratings, development, aging, sorting, and save data are unchanged. |
| A three-year Justin Jefferson extension replaces a $47.0M annual charge with $39.8M and creates $7.2M of room | The arithmetic is the existing modeled market extension, not a reproduced math error. The contract option now states that the three-year extension immediately replaces the current modeled annual charge and shows whether current room rises, falls, or stays flat. Meter effects and contract valuation did not change. |
| `/pro/`, modern cap growth, brief-based reactions, restructure reactions, draft value, and single-season variance | `/pro/` intentionally explains free public playtest access. The remaining observations are previously documented model or balance leads without new deterministic evidence. No paid access, economy, trade, meter, schedule, playoff, or simulation redesign was made. |

The report's passing retention, one-use restructure guard, old-dead rollover, cut-charge preview, trade effects, future-dead explanation, and Daily behavior were preserved. No code from this Thursday batch was pushed, merged, previewed, or deployed.

## 2026-11-04 Daily #238 / 2011 Philadelphia Turnaround report disposition

Source: [Google Doc `1cQH6bWnmdPjOsVlvSyIHcj-LBRmq-VFIQ9ZX7alNc4U`](https://docs.google.com/document/d/1cQH6bWnmdPjOsVlvSyIHcj-LBRmq-VFIQ9ZX7alNc4U/edit) and matching [Slack message `1793804845716689`](https://realestate-crm8266.slack.com/archives/C0CBV1ADPMX/p1793804845716689). These are duplicate copies of one manual production report against footer build `7ef0cc0`, covering Daily #238 and the 2011 Philadelphia Turnaround with seed `1422569074`. Findings were checked against the current source and the combined November 2–3 release candidate. Scoped November 4 implementation commit: `a2d4b77a1748601c0769bc93c2205eb74b175d39`.

| Finding | Disposition |
| --- | --- |
| Restructuring LeSean McCoy lowers the displayed cut-dead estimate while moving money into next year | The accounting was internally consistent but the button was incomplete. Restructuring lowers the current charge and therefore the modeled current cut charge; the pushed amount remains in the team's future-dead ledger and is not erased or charged twice. A regression now verifies both ledgers survive a later cut. The button distinguishes added current dead money and states that the team's pushed total remains. The win-now owner's +1 reaction versus a fiscal owner's −1 remains an intentional brief difference. |
| Waiting on Trent Cole's extension moves owner 92 → 93 without showing the choice effects beforehand | Confirmed pre-choice clarity gap. All three extension options now list their genuine owner, fan, and locker effects. The existing post-choice analytics and ledger still record the applied values, including meter limits. No effect changed. |
| `Next wave` appears to do nothing while a free-agent counteroffer is pending | Confirmed interaction clarity gap. The engine already rejected market advancement while any negotiation was open. The button is now disabled and relabeled for an open negotiation or counteroffer, with an adjacent status message telling the player to finish, accept, or walk away. Save/reload and the one-offer guard are unchanged. |
| Owner 96 → 96 says the gain was capped but not why confidence stops at 96 | Confirmed explanation gap. The owner meter now says that 96 is the ceiling and that it keeps every job from becoming completely risk-free. No meter maximum or balance changed. |
| A 2011 matchup/trade label says Washington Commanders | Confirmed modern-name leak. Pre-2020 Turnaround directories now use Washington's period-appropriate team name while retaining the stable `WAS` team ID, roster state, schedules, and save compatibility. |

The repeated weekly fan/locker itemization, punter abstraction, brief-based trade reaction, and cap-room observations were deduplicated against the queued November 2–3 fixes. The first-round return for a 74-overall player remains an unconfirmed value lead, not authority for another trade rebalance. The report's working trade effects, CPU free-agent handling, camp-cut accounting, decision blockers, draft numbering, injuries, scoped save replacement, and Daily streak were preserved.

## 2026-11-03 Daily #237 / Seattle Career report disposition

Source: [Google Doc `1y82-77bq7ybCdG9KOhc6em8W5xO7OQMveo48fWIhl0U`](https://docs.google.com/document/d/1y82-77bq7ybCdG9KOhc6em8W5xO7OQMveo48fWIhl0U/edit) and matching [Slack message `1793718654126529`](https://realestate-crm8266.slack.com/archives/C0CBV1ADPMX/p1793718654126529). These are duplicate copies of one manual report covering Daily #237 and an existing Seattle Career in 2033 with seed `3868239877`. Findings were checked against production source `7ef0cc0ba4b7550aca1c5a230e529f38946169e9`, with the separate November 2 local candidate `43d0cdf259d26a039cfe4a7dcfa87b10b59feca3` and its audit commit `8a7ed6c` explicitly treated as queued, not live. Local-only November 3 implementation commit: `38bcc8190aac823aab9010fe919b91e1146e9fee`.

| Finding | Disposition |
| --- | --- |
| A Poor deadline trade gives owner +4 under the build-young brief | Existing intentional split between asset grade and owner preference, previously documented and explained in the trade card. Good/Fair/Poor grades the return; the build-young owner can still approve moving an older player. One repeated example does not justify changing that balance. |
| Career cap room reaches $181M around the 2033 draft | Broad economy lead, not a reproduced arithmetic defect. The prior economy passes index new contracts and improve CPU retention, while existing signed contracts remain save-compatible. No second economy redesign was inferred from one long save. |
| Quarterly unused-cap penalties appear after free agency closes with substantial room | Existing quarterly review behavior. The report does not establish that useful signings were available or that the stated rebuild was intentional, so no penalty formula changed. Weekly explanations remain visible. |
| Camp has no kicker or punter | The existing camp screen already warns `K 0/1` and other thin groups before the season. The November 2 local candidate separately clarifies that punting is abstracted and is not a promise of a new punter system. No automatic signing or specialist redesign was added. |
| Two players named Felix Brooks remain in the existing Career save | Expected legacy-save behavior. Current generation avoids new exact roster/market collisions, but existing player identities are deliberately not rewritten. Prior placeholder-display fixes likewise did not claim to rename saved players. |
| Fan and locker changes after games lack the owner meter's explanation | Confirmed clarity gap. Weekly analytics and the ledger now show exact before/after values and reasons for owner, fans, and locker, including decisive-result modifiers and applied-versus-requested effects at meter limits. The underlying meter balance is unchanged. |
| The 2033 draft shows round-one pick 33 after the ordinary round | Not a draft-order arithmetic defect. Acquired picks are appended after the 32 standard picks in that round, so pick 33 is a valid extra pick; intervening CPU selections can advance without another user screen. The on-clock heading now carries the existing acquired-pick provenance so the extra selection is explicit. Ownership and lifecycle are unchanged. |
| Camp starts below OL, DL, or CB depth targets | Existing behavior already reports exact post-cut depth warnings such as `OL 2/3`, `DL 1/2`, and `CB 2/3`, while permitting a 22–26-player roster with a quarterback. No duplicate warning or mandatory roster action was added. |
| Daily's best answer appeared third again | Not a fixed-slot defect. Options are deterministically shuffled by date, challenge, and option ID. A 90-day check placed the best answer in slots 1–4 respectively 19, 28, 24, and 19 times; regression coverage now requires every slot to occur. |

The report independently confirms that the November 1 stale-trade-headline and missing-Career-history fixes are working in production. Its preserved injury consistency, Daily streak, and save behavior were not reopened. Free agency/restructure, Good/Fair trades, and fresh-Career replacement remain untested by this report rather than regressed.

## 2026-11-02 Daily / 1999 Rams Historical report disposition

Source: Google Doc `1ewqa3zWBBgU32b7_1Z-GAOkaAF8PCoT-H3SLB5JQti8` and matching Slack message `1793632678090099`. These are duplicate copies of one report against footer build `7ef0cc0`; there were no later replies or reports. The Slack post and Drive modification precede the report's stated test-end time, so every observation was treated as a lead and checked against exact source `7ef0cc0ba4b7550aca1c5a230e529f38946169e9`. Local-only implementation commit: `43d0cdf259d26a039cfe4a7dcfa87b10b59feca3`.

| Finding | Disposition |
| --- | --- |
| A championship changes owner 82 → 92 and fans 91 → 99, while the later year-end review says owner 92 → 92 without explaining the earlier gain | Confirmed explanation gap. The existing championship bonus remains +10 owner, +8 fans, and +4 locker, but it now records exact before/after values in the ledger, recap analytics, and season drivers. The year-end review explicitly identifies itself as a separate later review. A deterministic regression covers the reported meter values. |
| Owner 73 → 75 when advancing from the cap sheet into free agency | Confirmed overwritten explanation. A fiscal owner's existing +2 cap-discipline reaction was applied but immediately hidden by the free-agency headline. Closing the cap sheet now records and carries the exact meter change into free agency. No meter balance changed. |
| Injury report says nobody is out while the preseason card says Trent Green is hurt and a Week 3 card says Marshall Faulk is questionable | Confirmed shared-state gaps. The 1999 scenario now marks Green out for the season in roster state and removes copy implying he will soon heal. A pending injury decision now identifies its player as questionable in the injury report before the choice is resolved. |
| Historical salaries and free-agent asks consume implausibly large shares of the displayed $57.3M cap | Confirmed scaling defect. Historical caps below the modern baseline previously hit a `1×` salary floor, so asks stayed on the modern $322M scale. New market asks now scale to the displayed scenario cap with a conservative lower bound; modern and future cap scales are unchanged, and existing signed contracts/saves are not repriced. Todd Lyght and outside-market regressions cover the low-cap path. The UI states that these remain modeled, not verified historical accounting. |
| Three Historical offseason trade calls were all Poor | Not reproduced as a systemic defect. The existing 12-seed regression produces Poor plus Fair/Good calls, and the focused local browser run produced Fair, Fair, and Poor. A three-call sample does not support retuning trade value. |
| Draft shows overall picks 18, 36, and 54 rather than a full historical league order | Confirmed model-label ambiguity, not a pick-arithmetic defect. Historical mode uses a compact modeled league. The draft now shows both modeled overall pick and in-round slot/team count, and explicitly says it is not the original season's verified draft order. |
| Camp has no punter and the draft filter only shows K | Intentional model boundary. Punting is part of the special-teams abstraction and `P` is not a roster position. The filter now says `K / specialists` and the draft screen explains the abstraction. No new position system was added. |
| Free-agent buttons such as `More security · $11.9M × 4` are hard to interpret | Confirmed copy ambiguity. Buttons now name the strategy and show `$X/yr · N years`; the existing nominal total-commitment line remains visible. Negotiation economics and guards are unchanged. |

The report's passing save replacement, trade explanations, decision gates, name generation, call variety, playoff flow, and Daily behavior were preserved. Broader trade, punter, and historical-accounting redesigns were not inferred from the single report.

## 2026-11-01 Daily #235 / Seattle Career report disposition

Source: Google Doc `1Fyqbd7SP5r9OThQOxTWcGFyfH0zULzfkKrGImKDrOqU` and matching Slack report posted 2026-11-01. These are duplicate copies of one production report against footer build `7f997d2`; there were no replies or comments. The report covered Daily #235 and a Seattle Career with seed `3868239877`, completing 2032 and beginning 2033. Findings were checked against exact source `7f997d29f0074064387599c3576a3f85982dcdd9`. Scoped implementation commit: `71ebfef700eb8c66603e141ee12d069f39c379b6`.

| Finding | Disposition |
| --- | --- |
| Completed Seattle 2031 remains on its recap but is absent from Career history | Confirmed persistence-timing defect. A completed or fired Career year is now recorded as soon as the phase reaches recap/fired, rather than waiting for the next-season or new-job action. Legacy saves already sitting on an unrecorded recap are backfilled during ordinary load. Recording is keyed by year and team, and advancing, retiring, changing jobs, reloading, or repeating the helper cannot add the same row twice. |
| A kicker-free camp reaches a Week 1 option that says to trust the kicker | Confirmed state/copy mismatch. The conservative option now says `Trust the defense and field position` when the active roster has no kicker; rosters with a kicker retain the original copy. No automatic signing or roster-balance rule was added. |
| Declining a second trade call leaves the first accepted trade's owner-change headline visible | Confirmed stale-headline defect. Passing now writes a fresh neutral result stating that no move occurred and all three meters changed by zero. Repeated accept/pass flows are regression-tested. |
| An accepted legacy trade return appears as `MIA Replacement LB 22`; two players share the name Felix Brooks | Current generation already replaces emergency placeholders with deterministic names and excludes current league/market names from new draft names, so the exact-name pair is consistent with the older saved league rather than a current generator regression. Newly accepted legacy offers now replace an internal `Replacement` label with an honest city-based depth-player label while preserving the player ID and contract. Existing saved identities are not destructively renamed. |
| Restructure copy says it is not a savings plan after moving $12.6M forward | The arithmetic and owner/locker changes were correct. Copy now states directly that the move shifts a cap charge into next year and does not erase salary; the exact current-room and future-dead-money values remain visible. No restructure balance changed. |

The repeated build-young trade override, broad cap-room and meter-balance proposals, and OL-depth feature idea were not reopened without new deterministic evidence. The report's correctly working trade deltas, decision stops, negotiation locks, recaps, draft slots, and Daily streak behavior were preserved.

## 2026-10-31 Daily #234 / 2008 Detroit Turnaround report disposition

Source: Google Doc `1aCQGp3-0J0a37CmjUFxFuECXF9Sy7_mFO6EtFLxRIWI` and matching Slack report posted 2026-10-31. These are duplicate copies of one production report against footer build `3a02d34`; there were no replies or comments. The report covered Daily #234 and Turnaround #9 (2008 Detroit), seed `1602321443`. Findings were checked against exact source `3a02d347e5e853b49f5b1736bec483cd41ee7d76`. Scoped implementation commit: `e849c6d320b10228f8efc3fb5b148c6e9272808f`.

| Finding | Disposition |
| --- | --- |
| The overwrite confirmation does not say whether Daily progress survives | Confirmed copy gap. Every saved-file replacement warning now says that Daily Challenge results and the streak stay untouched. Save-slot behavior did not change. |
| Trade-call prose says `NO called about Cliff Avril` | Confirmed internal-label leak. Trade cards, contract-year calls, transaction logs, accepted-trade logs, and acquired-pick provenance now use the offering team's city, such as `New Orleans`, instead of its internal abbreviation. Team IDs and saves are unchanged. |
| The offseason cap sheet does not preview a cut's dead-money charge | Confirmed transparency gap. Every active-contract Cut button now shows the exact current-year dead-money charge that the engine will apply. The shared calculation is regression-tested against the resulting ledger. |
| A Good-value deadline offer can still lower owner, fan, and locker meters | Arithmetic was correct and already previewed, but the relationship remained easy to misread. Deadline copy now separates `Asset value` from `Brief reaction` and states that the asset grade does not set meter changes. The reported culture-brief effects remain unchanged. |
| Staff candidates do not preview meter effects before hiring | Confirmed modest presentation gap. Candidate cards now show deterministic owner, fan, and locker effects using the exact shared engine calculation, including applied-versus-requested effects at a meter ceiling. Hiring balance did not change. |
| Cap limit should appear beside cap room | Already present on the current cap sheet as `Limit $322.0M` directly below room, with current and future dead-money context. No duplicate label was added. |
| 0–16 Detroit drafts late and uses the game's modern cap | Previously documented scenario adaptations, not newly reproduced arithmetic defects. Turnaround keeps original-team players but uses the modern 17-game schedule, cap economy, and modeled league standings/draft order. No historical-accounting claim or redesign was added. |
| Quarterly unused-cap penalty and one season's result variance | Insufficient evidence for another balance change. Existing UI identifies the review threshold and affected weeks; one 8–9 run does not establish a formula defect. |
| Full playoff bracket | Deferred as a major feature proposal outside this maintenance batch. Existing recorded postseason results and champion recap remain available. |

The stale October 30 list, backup-quarterback valuation proposal, and already handled Historical/Turnaround items were not reopened.

## 2026-10-30 Daily #233 / New England Season report disposition

Source: Google Doc `1zYRZBu8-44dIhplY2rw_d7R6Ym9NLrgycLw4X3HOlGM` and matching Slack report posted 2026-10-30. These are duplicate copies of one manual production report against footer build `07192d9`; there were no replies or comments. The report covered Daily #233 and a 2027 New England Single Season. Findings were checked against exact source `07192d9a74773fdea067b378a01d6cd80bcbee95` and treated as leads.

| Finding | Disposition |
| --- | --- |
| A newly signed free agent immediately attracts an offseason trade call, then the same player is called about again | Confirmed eligibility gap. Offseason offers now exclude players signed in the current market. A player-level last-contact year also prevents another generated offseason or deadline call in the current and following season; the existing team/target variety history remains intact. No NFL transaction rule is claimed. |
| The final scouting-director hire changes meters without a visible delta or ledger line | Confirmed presentation-order defect. The hire already recorded exact meter changes, but opening the cap phase immediately replaced its headlines. The final hire now remains the visible headline with exact owner, fan, and locker before/after values plus current cap room; the decision ledger entry remains intact. |
| A.J. Brown remains out all season with `return date unavailable`; camp has one running back without a warning | Confirmed model/copy mismatch and depth gap. Initial injured roster entries without a return-week flag are season-long in the engine, so the UI now says `Out for the season · no projected return this season`. Generated short injuries retain their projected return week. Camp now warns when the post-cut roster is below the same position targets used by suggested cuts, without blocking the existing 22–26-player rule. |
| A costly backup quarterback is not flagged as low value in suggested cuts | Deferred. Suggested cuts already weigh rating, cap charge, position minimums, and new-deal protection. One contract example does not justify a new valuation system. |
| The league Super Bowl is only a line of text after elimination | Confirmed modest presentation gap. The recap now uses the already-recorded result to show a champion/runner-up score card. No result or bracket simulation changed. |
| `/pro/` renders Home while `/upgrade/` accurately describes free playtest access | Confirmed missing-route fallback. `/pro/` now serves the existing free-playtest access page; no billing or payment code was added. |
| Single Season does not expose its deterministic seed | Confirmed reproducibility gap. The desk header now displays the saved run seed in every phase. Generation and saves are unchanged. |

The report confirmed earlier Daily, trade-meter, fast-forward, cap, wave-label, free-agent, naming, and meter-itemization fixes. Those were not reopened. Good-value trade acceptance and Historical/Turnaround wave labels remain unverified by this report.

## 2026-10-29 free-agent negotiation feature

Source: direct product request to make free-agent negotiations more realistic. The production baseline signed a player immediately at one fixed asking price and term; there was no negotiation state, counteroffer, or repeat-offer guard.

The signing screen now offers three bounded choices: meet the ask for a guaranteed signing, offer an extra year of security for a modest annual discount, or submit a more aggressive team-friendly offer. Acceptance uses only visible model inputs—player quality, position value, age, roster need, retention status, market wave, price, and contract security. A lower offer can be accepted, countered once, or rejected with a specific explanation. No unmodeled outside bidder is claimed. The screen displays annual cap charge and total nominal commitment, while retaining one-click access to the credible guaranteed offer.

One submitted offer per player is enforced in the engine for that market window. Opening and cancelling the sheet does not consume it; an offer, counter, rejection, or walk-away persists through navigation and save/reload. Existing saves migrate with no open negotiation or consumed attempts. Existing signed contracts and player identities are unchanged.

Deterministic regressions cover cancellation, legacy migration, guaranteed-signing cap accounting, a persisted longer-term counter, duplicate counter submission, rejected lowballs, and switching offer paths after submission. A local 390×844 browser flow covered opening/cancelling/reloading, submitting an affordable offer, persisted outcome, and negotiation-sheet layout. The site header retains a pre-existing 24-pixel mobile horizontal overflow at the `Leagues` link; the new negotiation sheet itself did not overflow.

## 2026-10-29 Daily #232 / Historical / Turnaround report disposition

Source: Google Doc `1rl4Aa2bZ_OEEkC6lkpLNUFNINlbhhyObQ9utM4sGTR8` and matching Slack report posted 2026-10-29. These are duplicate copies of one manual production report against footer build `2e1ff5b`; there were no replies, comments, or save artifact. The report covered Daily #232, a full 2007 New England Historical season, and 2022 Denver Turnaround through Week 4 with seed `2813354582`. Findings were checked against exact production source `2e1ff5bf5f970fd42932df86fd6b5cc703eed128` and treated as leads.

| Finding | Disposition |
| --- | --- |
| A Poor deadline trade applies owner −2 instead of the chart's apparent −4 | The two values were intentionally different, but the relationship was too compact. Good/Fair/Poor is a modeled asset-value grade; the owner meter follows the stated brief. Deadline copy now says explicitly that the grade does not set the meter change and gives the exact owner, fan, and locker effects. No balance value changed. |
| Coach hires, free-agent signings, and postseason games lack meter itemization | Confirmed presentation gaps. Hiring and signing analytics now show exact owner, fan, and locker before/after values and applied changes. A user's playoff result writes the same itemization to the ledger and carries it into the next-round or recap analytics. Existing meter arithmetic is unchanged. |
| 2022 Denver uses a $322M cap and modeled dead money | Confirmed scenario-model limitation, not a historical-cap arithmetic bug. Turnaround uses original names/positions with the game's modern contract and cap scale; salaries, contracts, and dead money are modeled. The cap screen now states this directly and does not claim a historical transaction origin. No unsupported 2022 accounting was invented. |
| A real 5–12 team receives a late modeled first-round pick | Historical and Turnaround drafts intentionally use the simulation's modeled order and pick ownership, not the real season's draft slot. The draft screen now discloses that limitation. No pick was changed from the unseeded expectation. |
| A highly rated 2007 New England roster can finish 8–8 | Not a confirmed implementation fault. The game includes injuries, reduced effectiveness, generated opponents, and seeded score variance. One stochastic result does not authorize a simulation rebalance; no outcome was forced. |
| Outside free-agency Wave 2 conflicts with `Wave 1 of 2` | Confirmed numbering defect. The engine ledger now uses the same outside-market numbering as the board: retention stage, then outside waves 1 and 2. |
| Closing free agency with no expiring contracts says expiring names were kept | Confirmed false copy. The closing headline now says no unsigned contracts reached the market unless it can name players who actually walked. |
| A future 2008 pick appears under a generic `Extra picks owned` label during the 2007 draft | Confirmed clarity gap. Current-draft extra picks and future picks now render under separate labels. Pick lifecycle and ownership are unchanged. |
| Eliminated-team recap is easy to miss and `Patriots's` is malformed | The recap already displays the league Super Bowl above the expandable result list and simulates the remaining bracket after elimination. The possessive formatter is fixed for plural team names; no new postseason simulation was added. |
| `Fired at 20` is ambiguous | Confirmed copy gap. The owner meter now says the job ends at 20 or lower, with the existing hot-seat warning retained. |
| Both disabled fast-forward controls repeat `Resolve the desk decision first` | Confirmed duplicated-label gap. One status explanation now sits above the disabled controls while their labels remain `Sim to the playoffs` and `Finish the year`. |
| The completed Daily home card still says `Make today's call` | Confirmed against production. The completed card title now says `Today's call is in`; its action remains `View today's result`, and the next UTC puzzle resets both. |
| An unsigned free agent and a drafted player can share the same generated name | Confirmed generator scope gap. New draft classes now avoid exact names on every league roster and the active free-agent pool/board, while preserving IDs, ratings, RNG sequence, and existing saves. Existing duplicate names are not destructively renamed. |
| The Daily follow-up modal has only a `Not now` dismissal | Not reproduced in source. The shared modal already renders an accessible labeled close button and the underlying dialog primitive provides focus management, Escape, and backdrop dismissal. No duplicate control was added without a failing interaction trace. |
| Historical starting dead money lacks a transaction origin | The amount is modeled and no verified transaction origin exists. Copy now says it is a gameplay input with no claimed historical transaction origin and uses a modern economy scale. |

This pass preserves saves, free testing, original-roster provenance, the football logo, privacy pages, and the advertisements-off state.

## 2026-10-28 Daily #231 / Career report disposition

Source: Google Doc `1QGb84nASKvDDD-xjh0qb_aizC8fM9bYNNPJbtgUJKaY` and matching Slack report posted 2026-10-28. These are duplicate copies of one manual production report against build `334ca55`; there were no replies, comments, seed, save artifact, or screenshots. The report covered Daily #231 and an existing Dallas-to-Seattle Career through 2031. Findings were checked against exact production source tree `e5c5305581cbe0e6d8f7581b581390d57c33ee0d` and treated as leads.

| Finding | Disposition |
| --- | --- |
| Starting a new Career requires wiping Daily progress | Confirmed discoverability defect. The existing replacement operation already changes only the Career slot and presents an in-app confirmation, but its team picker appeared only after retirement. Active Career pages now expose `Start a new career`, explain that Daily and Single Season data remain intact, then use the existing replacement confirmation. The global wipe remains separate. |
| Sim to playoffs skips decisions that arise during fast-forward | Confirmed engine/UI mismatch. Player-initiated fast-forward reused the internal automation helper, which selected the first option for every new decision. UI fast-forward now stops as soon as an injury, owner, deadline, extension, or other pending desk item appears. Internal deterministic simulation retains its prior auto-resolution behavior. Save/reload preserves the stopped decision. |
| Positive cap room appears under `Get under the number` | Confirmed conditional-copy defect. Positive room now uses `Put your cap room to work`; the original warning remains for an over-cap sheet. |
| Trade returns expose `Replacement` names | Confirmed presentation/data defect. Newly generated depth players receive deterministic fictional names. Legacy placeholder players remain save-compatible and display honestly as a `depth` position on trade cards and accepted-trade copy. |
| Offseason trade cards omit meter and salary impact | Confirmed preview gap. Each card now shows the exact requested/applied owner, fan, and locker changes after meter limits plus the modeled cap-room change from outgoing versus incoming salary. The same calculation drives acceptance. |
| Generated draft names duplicate names already on the roster | Confirmed deterministic generator gap. New draft classes now avoid exact names already on the user's roster and remain unique within the class without changing rating, age, or college RNG. Existing saved players and classes are unchanged. |
| Draft ledger reveals the true grade before camp | Confirmed disclosure defect. Draft-time headlines and the ledger now show only the scout grade and say the full grade reveals at camp; underlying simulation ratings remain deterministic. |
| Completed Daily home card still says `Make the call` | Confirmed duplicate-CTA defect. Both Daily calls to action now use the same date-specific completion state and switch to `View today's result`; the next UTC puzzle resets them naturally. |
| Free-agency wave labels disagree | Confirmed terminology gap. The UI now names the first step `Retention stage`, followed by `Outside market · Wave 1 of 2` and `Wave 2 of 2`, matching the ledger's outside-market language. |
| A prior-season signing appears as the current recap's best call | Not reproduced. Season rollover clears the decisions ledger before the next owner meeting, and fired-GM job changes pass through that same reset. No save artifact was supplied, so no speculative filter was added. |
| Year-end confidence is not itemized | Existing behavior. The recap already displays the stored owner review before/after values and each applicable poor-record, unused-cap, or quarterback penalty under `Why the season ended this way`. The reported fast-forward issue hid intervening weekly decisions; stopping at those decisions restores the intended progression. |
| Cap inflation, fixed trade-grade mix, confidence farming, strength/results, and backup-QB asks | Deferred as balance leads without deterministic evidence. This pass does not add a broad economy, grading, simulation, or contract redesign. |

This pass preserves saves, free testing, advertisements-off state, original-roster provenance, and all prior fixes.

## 2026-10-27 Daily #230 / Historical / Turnaround report disposition

Source: Google Doc `1ffEyTnY26eGKR97c1CxOAEO8Y-55qEAkgzSBoBJKVnI` and matching Slack report posted 2026-10-27. These are duplicate copies of one report; there were no Drive comments or Slack replies. The report identifies footer build `4cf6cba` and describes scripted Daily #230, a full 2013 Seattle Historical season, and 2011 Philadelphia Turnaround through Week 6 with seed `1936146732`. It does not include a save fixture or screenshots. Findings were reproduced against exact source `4cf6cba4e67ba035fe42d881a8a1784ec4c976fc` and treated as leads.

| Finding | Disposition |
| --- | --- |
| A deadline offer can be below fair value while a youth-priority owner gains four points | The separate calculations were intentional, but the compact action button did not state why the owner approved a weak return. The decision now repeats the owner's stated build-young reason beside the exact meter effect and uses the same Good/Fair/Poor trade-chart label shown elsewhere. The owner effect was not changed. |
| Nine incoming offers were Poor, including a first-round pick for Golden Tate | Confirmed systemic calibration defect in Historical and Turnaround modes. Aggregate-only opponent rosters often cannot include a player, while offer construction targeted only 20–35% of the outgoing player's modeled value. In 1,050 deterministic pre-fix offers, 1,022 were Poor, 25 Fair, and 3 Good. Offer construction, shopping, and grading now share one age-, position-, contract-, player-, and pick-sensitive value chart. A post-fix 420-offer sample produced 216 Poor, 178 Fair, and 26 Good offers across all 14 historical scenarios. A first-round pick for Golden Tate is Fair; the same pick for Bobby Wagner remains Poor, so a first-round label alone does not guarantee value. |
| The player-shopping control disappears after one use | Confirmed presentation gap, not a repeat-action defect. Shopping remains deliberately limited to one request per offseason, but after that request is resolved the screen now says the request was used, incoming calls remain available, and the control resets next season. Save/reload preserves the used state. |
| Weekly owner confidence fell without a visible calculation | The weekly engine already recorded result, margin, quarterback, and quarterly unused-cap components, but showed only the final value. Weekly analytics and the ledger now display the exact before-and-after confidence values followed by the existing itemized reasons. The reported Philadelphia seed is regression coverage; no meter values were rebalanced from the anecdote. |
| Daily result text briefly remained after navigation to Historical | Not reproduced as durable route state. Daily result state is page-local and the destination page unmounts it; no stale text remained after navigation settled. No speculative state reset was added for a transient frame described without a screenshot. |
| Seattle went 16–0 with a large point differential before losing the conference game | One plausible upset is not evidence of a deterministic defect. No difficulty, score, playoff, or grade rebalance was made from a single run. |
| Restore Pro | Excluded. Public free testing remains intentional and billing is outside this report's authorized scope. |

The report says prior career handoff, year-end, firing, postseason, and generated-name fixes were not retested. This pass does not claim new coverage for those observations and does not activate ads, tracking, payments, cloud saves, or a backend.

## 2026-10-26 Career / Daily #229 / quick Season report disposition

Source: Google Doc `1IEqCrNsR09XQc0IL9vyKvWPA-5AQ9WdPUXYyZHkMHj0` and matching Slack report posted 2026-10-26. These are duplicate copies of one report. The report identifies footer build `38cc802` and describes scripted DAL 2027–2029, SEA 2030, Daily #229, and a quick KC Season free-agency pass, but supplies no seed or save fixture. Screenshots mentioned by the report were not available in this coding environment. Findings were reproduced against exact source `38cc802bee1b8ace9528708a54de1b80d0eb6ae2` and treated as leads.

| Finding | Disposition |
| --- | --- |
| A fired Dallas GM taking the Seattle job sees the Dallas owner, Dallas Ledger, old cap charge, and stale owner-confidence values | Confirmed job-context defect. The job change correctly activated Seattle's cap-liability ledger but retained Dallas's owner, headlines, staff market, fan/locker meters, and rollover copy. A new job now deterministically creates a different owner and staff market, resets the new building's meters, regenerates the brief and all three headlines for the new team, and explains both the active cap ledger and that old-team liabilities stayed behind. League rosters and team-owned cap liabilities remain intact across the job change. |
| A below-fair deadline offer can still raise owner confidence by four | Arithmetic is intentional but the two judgments were conflated. Trade-chart value considers player age, position, contract, and pick value; owner reaction follows the stated team-building priority. A youth-priority owner can therefore like adding a pick even when the return is below chart value. The deadline now explicitly separates those judgments and still displays the exact owner/fan/locker effects. No automatic penalty or reward was changed. |
| Trade cards and the post-trade ledger use incompatible grade words; a shopped player has no grade before acceptance | Confirmed presentation defect. One shared vocabulary—Good, Fair, or Poor value for you—is now used by cards, shopped-player offers, and the post-trade analytics headline. Shopped offers display both grade and exact owner-confidence effect before acceptance. The misleading statement that future dead money and picks both “travel” was replaced with accurate copy: compensation goes on the current draft board while restructure dead money remains with the club that created it. |
| End-of-season owner changes are unexplained | Confirmed presentation gap. The recap now records and displays the exact confidence value before and after the year-end review, plus each applicable poor-record, unused-cap, or quarterback penalty. Playoff-round meter changes remain visible when those games are played and are not double-counted as year-end review. |
| Cap room grows sharply in years two and three | No new arithmetic defect was found. In 32 deterministic Dallas careers (96 seasons), average opening room was $28.0M, $93.6M, and $163.1M in years one through three, while room after automated retention/acquisition was $31.0M, $43.6M, and $32.0M. This supports the existing distinction between an opening sheet with expired deals excluded and the roster after spending. No broad economy rebalance was added from this unseeded report. |
| CPU superstars are released after retention | Releases occur but are not categorical. Across the same 96-season trace, 732 CPU players rated 90+ reached an expiring decision and 88 entered an outside market, about 12%; the rest were retained under the existing quality-, age-, position-, and cap-sensitive model. A zero-release rule was not added. |
| A Week 6 firing says cap remained “at season end”; all job offers use identical copy | Confirmed copy defects. Fired-state drivers now say the cap remained “when the job ended.” Job offers now identify three distinct roster situations and show a modeled roster-power baseline instead of repeating one generic sentence. |
| Caller/target repetition and generated-player name collisions | Confirmed bounded variety gaps. Caller and target history now spans four three-offer windows instead of two, while still allowing a fallback when no alternative exists. Draft classes now assign 110 unique deterministic names from the existing fictional name pool; positions and ratings remain generated simulation data. |
| “Sim to playoffs” appears during the playoffs; Super Bowl runner-up shares as `SUPERBOWL`; opening the outside market gives no advance warning about unsigned players | Confirmed UI/copy gaps. The no-op playoff button is replaced by one `Finish the postseason` action. Runner-up share cards say `RUNNER-UP`. The retention screen warns before advancing that unsigned players become available to other teams and may not return on a later board. |
| Restructure +1, cutting an elite player without an extra owner penalty, and the reported Split-the-difference meter jump | Not changed without a seed/save trace. Existing actions can combine their explicit decision effect with separate phase or weekly effects; this pass exposes exact recap/trade effects but does not impose new balance penalties from estimates. |

An updated deterministic audit completed 32 strict seasons across eight four-year careers plus four continuation seasons, all gameplay phases, 1,486 actions, and 2,976/2,976 CPU draft-player placements with no findings. This pass does not activate ads, tracking, payments, cloud saves, or a backend.

## 2026-10-25 Daily #228 / Historical / Turnaround report disposition

Source: Google Doc `1Jl6O5CMgerxLPNmqbhvPrROlnbgcW6RXUozpx-GRkvw` and matching Slack report posted 2026-10-25 at 14:12:57 UTC. The Drive document was created at 14:13:05, modified at 14:13:07, and claimed a 14:25 finish, so the coverage chronology is internally inconsistent. The report identifies footer build `dfb35ff` but supplies no screenshot or save. Findings were reproduced against exact production source `dfb35ffcb93a9fd56a93bf7071f9e7844a01c1c2` and treated as leads.

| Finding | Disposition |
| --- | --- |
| Historical 2007 New England and 2019 Cleveland Turnaround outside free-agent boards are empty | Confirmed architecture gap. Historical opponents intentionally use aggregate ratings and no player rosters, leaving no expiring opponent players from which to build a market. Wave one can still be empty when the user's roster has no expiring deals; historical modes now receive two deterministic six-player outside waves of clearly labeled fictional, modeled candidates. The exact reported Cleveland seed was replayed through both waves and save/reload. Original rosters remain unchanged and no modern real players are imported. |
| Cleveland unused cap received no visible quarterly review | Arithmetic was present but presentation was weak. In the exact reported seed with no free-agent spending, room moved from $116.9M to $110.4M and the ledger applied unused-cap penalties on losses in Weeks 4, 8, 12, and 16. The review applies only when at least 18% is unused and a loss lands in Week 4, 8, 12, 16, or the final week; wins do not receive the penalty. The regular-season screen now shows when that review is active and states the exact trigger. No broader penalty was added. |
| An unanswered Week 10 deadline decision hides Play the week while simulation remains available | Confirmed interaction gap. A desk decision intentionally replaces the week action, but the screen did not explain that gate and the simulation controls remained enabled. The decision now says it must be resolved, and play/simulation controls consistently block with that explanation until a choice is made. |
| Cleveland 2019 owner meeting says 2027 | Confirmed initialization-order bug. Turnaround creation changed the simulation year after the owner brief was generated. It now regenerates the brief for the sourced scenario year. |
| Historical starting dead money is unexplained | Confirmed provenance gap. Historical cap screens now call the starting dead-money amount a modeled gameplay value rather than verified historical accounting. The values were not silently zeroed. |
| Deadline trade value and meter effects are unclear | Confirmed presentation gap. Deadline copy now states whether the modeled return is near or below fair value and displays the exact owner, fan, and locker effects. All desk decisions now show meter before/after values in the analytics headline. |
| Eliminated-team and fired recaps are thin or awkward | Confirmed bounded copy gap. League Super Bowl copy now names the user's actual exit instead of saying only that the season was already over. Fired screens retain the final line and add the same factual record, cap, quarterback, and meter drivers used by the normal recap. |
| 15–2 Cleveland exit labeled Wild Card; high year-three cap | The round-label bug was not reproduced. In 100 varied Cleveland seeds, the sampled 15–2 first-game exits were correctly labeled Divisional; another 15–2 run reached the conference round and a 16–1 run reached the Super Bowl. The cap concern was addressed by the published `dfb35ff` balance release and is not being rebalanced again from this unseeded carryover alone. |

Already-reported working items—camp-cut preview, offseason phone closure, build footer, recap explanation, recorded playoff list, and Daily—remain regression coverage. This pass does not activate ads, tracking, payments, cloud saves, or a backend.

## 2026-10-25 scripted 20-run follow-up disposition

Source: user-provided summary of 20 Season runs and 20 three-season Career runs. The tester explicitly described scripted clicks, did not provide a build identifier, and asked that the observations be treated as leads rather than hand-verified findings. Findings were checked against production baseline `e8b287bf916a4d7b6dcdf2008e8b47a22786a8e2`.

| Finding | Disposition |
| --- | --- |
| Restructure dead money follows the GM to a new team | Confirmed state-ownership defect. Current and pushed dead money were stored only on the active season, and `takeJob` changed the team before rollover. Liabilities are now tracked by team; rollover converts each club's pushed amount into that same club's current charge before the new job becomes active. Legacy saves initialize the ledger from their current club only, without inventing other-team debt. Tests cover the reported Carolina-to-Las Vegas shape, an 18.7M legacy Tampa Bay-to-Cleveland shape, and save/reload. |
| Camp cuts have no dead-money cost | Confirmed. Camp releases now add a visible estimate and a contract-based charge: replacement/minimum deals have no charge, drafted deals use a smaller modeled charge, and veteran or same-year signed deals use larger modeled charges. The final decision log records the amount. These are simulation rules, not representations of verified NFL contract guarantees. |
| Play the week silently stalls with a pending trade offer | Partly confirmed. The engine already rejected advancement with a specific review message and no roster mutation, but the week and season-simulation buttons remained enabled. They now disable and explicitly say to review the visible offer first. Accepting or declining remains deliberate. |
| Trade-call labels read backward; any accepted deal raises owner confidence | Presentation issue confirmed; arithmetic claim not reproduced. The value badges now say `Good value for you`, `Fair value for you`, or `Poor value for you`. Current engine behavior already gives +4 owner confidence for a bargain, +1 for fair value, and −4 for a poor-value deal, so no new automatic acceptance bonus was added. |
| Only Daily, Season, and Career are available | Not reproduced. The verified production artifact exposes Historical and Turnaround navigation and distinct pages in addition to the three named modes. The report did not identify which build it loaded. |
| Production build cannot be identified | Confirmed visibility gap. The footer now embeds the hosting provider's real commit SHA when supplied at build time, shortened for display with the full value in the title; local or unknown builds say `Build unknown` rather than claiming a release. |
| Cap room reaches 100–220M | Confirmed at the cap screen but separated from end-of-offseason room. In a 50-seed Seattle baseline, optimized year-three opening room averaged $179.5M because expired contracts were correctly excluded; after retention and outside signings, regular-season room averaged $25.9M. Deliberately making no moves left $244.9M. The local balance follow-up makes that obligation explicit, recommends retaining affordable core players in automated paths, expands outside boards from four to six, and strengthens CPU retention. It does not force spending or reprice existing contracts. |
| Older free agents retain peak annual asks | Confirmed formula limitation. The local follow-up applies a bounded age adjustment to new-market annual asks while protecting elite quarterbacks, elite players, and quality linemen from being treated as worthless. Contract terms remain shorter for older players. |
| Owner confidence falls sharply, including after winning records | Confirmed compounding behavior. A baseline 10–7 Seattle season lost 15.2 owner points on average during the regular season because unused cap was penalized after every loss. The local follow-up checks unused cap quarterly, uses a cap percentage instead of a fixed dollar threshold, exposes every weekly component, and retains poor-record, weak-QB, blowout, and firing consequences. |
| Roster strength feels weakly related to results | Measured as a tuning question, not a missing relationship. Across 9,088 baseline team-seasons, end-state strength correlated 0.383 with wins, strength correlated 0.509 with point differential, and point differential correlated 0.790 with wins. The local economy changes raised strength-to-wins modestly to 0.411 without changing game-score variance or forcing standings. |
| Trade calls repeat | Confirmed variety issue, not a stuck-offer bug. Baseline consecutive seasons repeated at least one target in 41/99 optimized pairs and 47/85 minimal pairs. The local follow-up remembers a bounded two-season window, rotates callers and targets when alternatives exist, and expands value-specific prose. |
| Grades are generous | Existing transparent rubric remains unchanged in the local follow-up. The report supplied preferences rather than an arithmetic contradiction, so no separate grade nerf was bundled into economy work. |

The current build also contains all earlier QA disposition records below. This follow-up does not activate ads, tracking, cloud saves, payments, or a backend.

### Balance follow-up — published as `dfb35ff`

The local branch was compared with production `07f0f8a` using 50 deterministic Seattle seeds for an optimized retention/acquisition strategy and 50 for a deliberate minimal-move strategy, up to three years each. The optimized path entered the regular season with average room of $45.4M in year two and $33.1M in year three; the minimal path retained $115.7M and $244.9M respectively, preserving a meaningful consequence for refusing to build the roster. Expanded boards exposed more mid-tier choices while stronger CPU retention reduced outside 88+ signings from 205 to 181 across comparable completed seasons. No Seattle threepeat occurred in either baseline or follow-up samples.

For owner confidence, 44 follow-up Seattle seasons ending 10–7 lost 11.3 points on average during the regular season, down from 15.2 across 41 baseline cases. A separate 320-run all-team sample still fired minimal-move GMs for sustained poor performance; an eight-career, 20-year minimal-move probe fired every GM between years two and seven. The penalty was reduced, not removed.

A 16-career optimized long-run sample across Seattle, the Jets, Kansas City, and Atlanta completed 320 seasons with no engine failures. The maximum user title streak was five, all 32 teams won at least one title, and the most frequent champion was Kansas City at 54/320. The optimized user won 117/320 titles, so strong play remains highly successful and broader difficulty remains a product-tuning consideration. Year-20 user cap room ranged from −$0.8M to $97.0M. This sample is evidence against a permanent locked dynasty, not proof of perfect parity.

No score variance, playoff seeding, grade formula, existing contract charge, save key, entitlement, advertising, or network behavior changed in this balance follow-up.

## 2026-10-24 all-team and 20-year report disposition

Source: user-provided summary and Google Doc `1iYdGecoscnjIBEDW4OwnUXHt-NOEvScFraNe5KZ3Fzc` (title: *RunTheRoster Career Playtest – All 32 Teams + Jets 20-Year (2026-10-24)*, created 2026-10-24 23:21:52 UTC). The report has no tested commit, seed, or run timestamps. Findings were reproduced against production baseline `2f969d5fb68ba2cb36ab59d5edc5910d48eb9176`; report explanations were treated as hypotheses rather than proof.

| Finding | Disposition |
| --- | --- |
| “Listen to calls” immediately trades the player | Confirmed. The contract decision directly removed the player and created a pick. It now creates a visible offer; the roster cannot advance until the GM explicitly accepts or keeps the player. |
| Acquired picks disappear; trade-down estimates and the final pick are wrong | Confirmed in bounded cases. Acquired rounds 1–3 remain in the interactive order, acquired rounds 4–7 now become sourced staff auto-picks, and consumed/stale entries are pruned. Trade-down copy and execution use the same exact target overall pick. No trade-down is offered without a later pick in that round; a legacy impossible offer closes without moving a pick. |
| Rounds 4–7 are automatically selected | Current intentional design, not changed into seven interactive rounds. The existing draft and camp logs identify every user auto-pick; acquired late-round picks now appear there too. |
| A used restructure button remains actionable | Confirmed presentation defect; the engine already rejected a second restructure. The button now disables as “Already restructured” and resets next season. |
| Suggested cuts drop fresh re-signings or leave bad positional depth | Partly confirmed. Existing minimums already protected QB/WR/line/secondary depth and one kicker. Fresh same-year deals now receive a meaningful selection preference without becoming uncuttable. |
| Listening, extension, contract, injury, and hot-seat actions lack state clarity | Fixed bounded gaps. Listening requires acceptance, a same-year signing is excluded from the Week 13 extension prompt, free-agent cards show projected term, roster injuries show a modeled return week when known, and owner confidence at 35 or below shows a prominent warning. |
| Super Bowl runner-up is described as already eliminated | Confirmed. Runner-up headlines now name the Super Bowl loss; non-participants retain the “season already ended” distinction. The recap also exposes the already-recorded playoff results without inventing missing games. |
| Draft position ignores the previous record | Confirmed. Later career base order used roster power. It now sorts from the prior season’s wins and point differential, with projected roster power retained only as the year-one fallback. This is still a simplified order and does not model traded original slot ownership or the full NFL tiebreak procedure. |
| Cap room grows from tens of millions to roughly $330M | Confirmed systemic scaling defect. In the 16-career baseline, average unused room rose from 9.8% of the cap in year 1 to 38.7% ($315.1M) in year 20. New renewals, outside contracts, rookie deals, and replacement deals now scale with the current cap; existing signed contracts are not retroactively repriced. Among the 13 careers that reached year 20 post-fix, average unused room was 3.3% ($26.8M). |
| A user dynasty becomes effectively permanent | Confirmed systemic balance defect. A seasonal strategy modifier accumulated across years, and unsigned outside free agents vanished instead of joining rivals. The modifier now resets at rollover and remaining quality free agents sign with cap-compatible CPU teams. Across the same seeded audit, the longest title streak fell from 17 to 5 and distinct champions rose from 27 to 31. Three of 16 optimized careers now ended in firing; 13 completed year 20. Those surviving optimized user paths remained unusually strong and won 98 titles before termination, so broader CPU roster construction remains a future balance area rather than hidden parity logic. |
| Veteran decline is too weak | Partly supported. The cited age-37 rating alone is not proof, but the model used one uniform decline. Age-35+ decline is now position-aware: skill/coverage positions fall faster while quarterbacks, kickers, and linemen follow different curves. Good late-career players remain possible. |
| Owner confidence sits near 96 and one bad year is always forgiven | Partly confirmed. Optimized title contenders still earned high confidence, but the seeded two-year firing regression stopped producing any firings after the cap correction removed an unintended penalty. A loss now costs three owner points rather than two, while wins still recover one; weak-quarterback, unused-cap, blowout, and end-of-year penalties remain. The 40-seed two-year regression again includes firings without making job loss automatic, and the UI elevates the existing hot-seat warning. No migration fires an existing GM. |
| A 16–1 divisional exit can earn A+; a 9–8 champion can earn A | Current transparent rubric, not changed solely to match a preferred letter. Record, playoff finish, owner, locker room, and cap all contribute; a great regular season and a championship can each support a high grade for different reasons. |
| Specific teams win too often or results are random | The earlier 320-season varied-seed audit did not show fixed Dallas or Detroit outcomes. This long-career post-fix sample produced 31 different champions. No result was forced to match standings, and no team-specific nerf was added. |
| Real players eventually disappear | Expected over a 20-year fictional continuation, not data loss. Original players age out and generated draft classes replace them. The game already labels generated prospects/free agents and does not claim authentic future rosters. |
| Repeated owner goals, prompts, and recap prose | Existing current-main work already makes owner briefs year- and result-aware and deduplicates consecutive substantive result headlines. The report has no build identity, so verbatim repetition was not assumed to be a current regression without a reproducible trace. |

The baseline and post-fix comparison used four teams (NYJ, KC, ATL, NE), four deterministic seeds each, and up to 20 seasons per career. The strategy used the engine’s sensible best-available staff, affordable high-value free agents, roster-need drafting, and explicit decision defaults. All 16 baseline careers completed 20 years; post-fix, 13 completed and three ended in performance-based firing. No run crashed. This is a deterministic simulation audit, not a claim that every possible human strategy is balanced.

## 2026-10-24 AFC East two-season report disposition

Source: user-provided results from two Career seasons with Buffalo, Miami, New England, and the New York Jets. Audited against production baseline `04df41e8b8796e50b9ad387e3fbdc4e290396086` with deterministic cap traces and a 40-seed sample for each AFC East team (160 career starts, 320 total seasons).

| Finding | Disposition |
| --- | --- |
| Own stars can be unaffordable in the first retention wave, followed by large unused room | Confirmed accounting/sequencing defect. Expired prior-contract charges were still included in cap space until unsigned players were removed after free agency closed. The baseline Jets trace counted $76.6M of expired charges, displayed −$13.1M initially, auto-restructured $16.8M into the future, and then rejected Garrett Wilson's $21.7M ask against only $3.7M of displayed room. The corrected trace excludes expired deals until renewed: $63.5M of opening room, no forced restructure, and Wilson's unchanged $21.7M market ask fits. Unsigned expirations walking no longer create a late phantom cap jump. |
| Dallas repeatedly reaches the 2027 Super Bowl and Detroit repeatedly wins in 2028 | Not reproduced as a fixed or dominant outcome. Baseline sample: Dallas appeared in 9/160 2027 Super Bowls, Detroit won 7/160 2028 titles, and 30 different champions appeared across 320 seasons. The post-fix sample remained broad at 29 champions, with Dallas 11/160 and Detroit 8/160. Deterministic seeds intentionally replay the same result; varied seeds do not lock those teams in. |
| Regular-season record barely shapes playoff outcomes | No bracket defect found. Record determines division winners, seed, bye, and home field; current roster strength, staff effects, injuries, and seeded matchup variance determine each game. Upsets remain intentional. The playoff screen now states that model directly. |
| A 9–8 champion receives an A grade | Not treated as an arithmetic defect. The modern rubric starts at 60, adds 1.55 points per net regular-season win, adds 20 for a championship, then applies owner, locker-room, and cap adjustments. A sampled 9–8 champion remained an A rather than an A+. The recap now discloses the weighting and shows the exact regular-season and postseason contributions; the title bonus remains intentionally substantial. |
| Super Bowl losing scores cluster near 9 | Confirmed distribution concern, not a fixed-score bug. Baseline average losing score was 14.96, but 98/320 (30.6%) were 10 or fewer. Modern postseason variance was narrowed while leaving regular-season and historical-mode variance unchanged; post-fix average was 16.59 and 61/320 (19.1%) were 10 or fewer. The same post-fix sample still produced 29 champions, preserving plausible upsets. |

Regression coverage verifies that expired charges do not consume room, an expired contract cannot be cut or restructured as active, Garrett Wilson can be retained at the unchanged ask, cap room does not jump when other expirations walk, and a varied-seed playoff sample retains champion diversity without making scores at or below 10 the dominant result.

## 2026-10-24 QA report disposition

Source report: Google Doc `1C-g5TmeyPncLHqkTaWHYoxMRWgMB_5YfjQuD_2FLeZ8`, created 2026-10-24 at 14:07 UTC. The report did not identify a commit or build, so every finding was checked against production baseline `b604ac3c505cc185e2fd2930b6e17a774d72550c`. Scoped repair commit: `70015e3`.

| ID | Disposition on `70015e3` |
| --- | --- |
| 1. Play-through injury shown as Out | Fixed. Choosing to play now keeps the player active at reduced effectiveness through that game. Any deterministic aggravation is resolved and explained after the result. The limited state survives save/reload. |
| 2. Unexplained acquired draft pick | Fixed. Accepted player/pick trades, deadline deals, contract-year deals, and accepted draft-day trade-downs retain a source label through the draft log. Declining or closing an offer does not create a pick. Legacy source-less picks remain honestly labeled as earlier trades. |
| 3. Dead-money transition | Accounting was already moving pushed money into the next season rather than deleting it. Fixed the visibility gap: cap, meter, recap, and rollover log now distinguish current dead money from next-year pushed obligations and explain the clearing/rollover amounts. |
| 4. Blank GM name copy | Existing normalization already prevented `GM GM`; improved sentence grammar to use `The GM` when no personal name is supplied. Browser-tested through start and reload. |
| 5. Missed-playoff trophy recap | Fixed. The recap names the league champion and explicitly says the user's season had already ended. |
| 6. Unexplained Owner changes | No indiscriminate rebalance. Owner-meeting options now display their exact +8/+2/−6 effects, and the offseason reset records the previous and new values. Existing bounded firing and poor-season penalties remain covered by seeded tests. |
| 7. Cap Health inconsistency | Fixed the presentation and calculation. `Cap flexibility` is normalized to the cap limit and incorporates cap room, current dead money, and next-year pushed money; exact dollar context appears beside the meter. |
| 8. Draft filters/sort | Added modest position filtering and scout-grade/position sorting while retaining the focused eight-player board. |
| 9. Repeated headlines and Bears grammar | Fixed for consecutive results. Headline selection compares substantive prose with the previous week's serialized headlines before adding the new week prefix, including after save/reload; all three outlets have alternate result lines. The week remains visible for context, and Chicago Bears references use plural grammar. This is a one-week no-repeat window, not a promise that prose can never recur later in a season. |
| 10. Re-sign prompt, owner brief, copied state | Fixed dynamic remaining-player copy, grammatical/year-aware owner briefs, and result-specific copy status that clears after timeout, content change, or reload. |
| 11. Daily grammar and visible internal code | Fixed the fictional archetype article/capitalization and removed `RTR1`/`NFLGM1` codes from the normal text, native share, and image. Manual room import remains available through an explicit `Copy result code` control. No mass Daily rewrite was made. |
| 12. Elite free-agent affordability | Reproduced but uncommon. A focused 200-seed year-two Giants probe found Lamar Jackson and Fred Warner together and initially affordable in 3 seeds; seed 145 reproduced the reported $59.0M + $24.2M asks. The older 50-seed test only established that Lamar, Warner, and Derrick Henry were never all available together, so it did not rule out the reported pair. No global economics rebalance was made from a 3/200 result; pair frequency and year-two cap room remain an explicit tuning consideration. |
| 13. Stats and upcoming contracts | Already delivered and discoverable through the `Stats` link on Career, Desk, Daily, and footer navigation; no duplicate implementation. |
| Playable playoff weeks | Deferred as the report's major feature idea and explicitly outside this maintenance scope. |

Verification for this batch and its scoped follow-up: 68/68 Vitest tests, ESLint, `tsc --noEmit`, static production export using Next's webpack builder with offline Google-font mocks, and isolated headless-Chrome checks at desktop and 400×742 mobile-equivalent viewport. Browser checks covered a blank-name Career start and reload, limited injury save/reload and game resolution, consecutive headline deduplication after reload, Daily normal-share privacy, explicit code export, copy-state reset, and Stats discoverability. No existing browser save was used.

Date: 2026-10-22  
Branch: `fix/training-camp-persistence`  
Production baseline: `main` at `24787a4`  
Local camp-selection fix: `a9106af` (not pushed or deployed)

## Repair verification (local branch only)

The audited defects are repaired on this branch; production remains unchanged. The repair includes:

Core repair commit: `833dba8` (`Fix audited career mode defects`). A follow-up commit adds backward-compatible recovery for legacy saves already paused at a deadlocked training camp.

- drafted players now join the roster of the team that owns the pick;
- accepted trades move the outgoing player to the offering team exactly once;
- every active modern team receives a replacement quarterback when needed and is restored to a 22-player minimum before camp, including the user team;
- accepting a job rolls the existing league into the next year instead of recreating the 2027 baseline;
- each player can be restructured only once per season;
- free-agent waves page through a stable offseason pool;
- used and stale acquired-pick entries are removed;
- phase-changing UI actions take a synchronous 450 ms lock, preventing a second mobile tap from activating a newly rendered control; training-camp checkbox editing remains responsive.

Post-repair stress command:

```sh
AUDIT_CAREERS=200 AUDIT_SEASONS=20 AUDIT_CONTINUATIONS=0 \
  ./node_modules/.bin/vite-node --config vitest.config.ts scripts/audit-careers.ts
```

Results: all 200 careers completed all 20 seasons without audit-only roster injection (4,000/4,000 seasons, 199,207 actions). All 372,000 CPU draft selections appeared exactly once on the selecting team's roster. The invariant scanner reported zero findings. Direct probes also confirmed a 2036 firing advances to 2037 on a new team, a second same-season restructure is rejected, the traded player has exactly one destination owner, wave-two free agents match the stable expected window, and a roster cut to ten recovers to 22 players with two quarterbacks before a valid camp submission.

Targeted regression results: 21/21 tests pass across two files. ESLint and `tsc --noEmit` pass without warnings or errors.

Emergency roster recovery runs after the draft, at season rollover, and while loading an older save already paused at training camp. If an active modern roster has no quarterback, it first adds a replacement quarterback; it then fills to 22 players using the normal position cycle. User replacements are 60 OVR, CPU replacements are 66 OVR, and every replacement is age 24 on a one-year, $0.9M contract with potential two points above overall. Those charges are ordinary roster payroll and therefore count in cap calculations; they are not hidden audit fillers. Locked historical teams represented only by aggregate ratings are left unchanged.

Existing version-1 saves remain compatible. The two new serialized collections (`restructuredIds` and `faPool`) are optional and default to empty during load. An older save already stuck at camp is normalized to a valid minimum roster and gets recalculated suggested cuts without overwriting the original stored object until the profile is next saved. A pre-update restructure cannot be inferred from legacy data, so a mid-cap legacy save can use one additional restructure after upgrade; subsequent attempts are blocked. A mid-free-agency legacy save remains loadable and establishes its stable pool the next time the board advances, but cannot reconstruct the exact original market snapshot that was never stored.

At a 400×742 responsive Chrome emulation viewport on the isolated local origin, rapid double taps produced exactly one season start, owner decision, staff hire, restructure, free-agency wave change, trade acceptance, draft-trade response, draft selection, weekly decision, played week, and season finish. Ordinary single taps still work. A deliberate later restructure showed the new rejection message. Staff, cap, camp-cut, and week-two state survived reload/navigation interruptions; an unaffordable signing did not mutate the phase; the console reported no application errors. This is browser emulation, not physical-device coverage.

Production-build verification remains blocked by the execution environment. The default Turbopack build still fails when its CSS worker attempts to bind an internal local port, including after an elevated retry. Installing the official `@tailwindcss/postcss` dependency needed for a styled webpack fallback was denied by the environment's dependency-download approval gate. The earlier webpack output remains explicitly non-deploy-ready because it omits generated Tailwind utilities.

The remainder of this document records the original audit evidence that led to these repairs.

## Scope and method

The audit exercised the engine directly with deterministic seeds and JSON save/reload checks. It also used an isolated Chrome Incognito origin for browser checks, so no existing user saves were changed.

Primary stress run:

```sh
AUDIT_CAREERS=200 AUDIT_SEASONS=20 AUDIT_CONTINUATIONS=200 \
  AUDIT_SERIALIZE_CAREERS=2 \
  npx vite-node --config vitest.config.ts scripts/audit-careers.ts
```

Coverage from that run:

- 200 strict careers, targeting 20 seasons each.
- 3,280 naturally completed seasons; 93 careers completed all 20 seasons.
- 107 careers stopped at training camp because the user roster had no quarterback.
- 146,386 engine actions.
- Every naturally reachable phase was exercised: intro, staff, cap, free agency, trade, draft, camp, regular season, playoffs, and recap. The fired state is covered by a serialization regression test and a direct future-year job-change probe.
- 4,000 additional continuation seasons completed after the audit harness inserted a minimum roster and quarterback only when required. These fillers are audit-only and do not conceal the strict-run failure count.
- 314,991 CPU draft selections were recorded; zero selected players appeared on CPU rosters.

A corrected deep-invariant continuation sample also ran 20 careers for 20 seasons (400 seasons). It found 3,420 observations of expired entries retained in `extraPicks` and no duplicate player IDs, ownership collisions, non-finite player values, negative cap charges, cap arithmetic mismatches, invalid current draft owners/overall numbers, retirement-filter violations, or post-camp user/CPU minimum-roster violations.

## Findings

### P0 — CPU draft selections disappear

Impact: CPU teams do not actually receive any of their drafted players. Long-term league development is replaced by generic 66-overall camp fillers, so roster strength and player progression are not credible.

Evidence: all 314,991 CPU selections observed across 3,387 draft classes were absent from CPU rosters. `assignPick` records the prospect on the pick but constructs and inserts a `Player` only inside `if (!cpu)` (`lib/engine/season.ts:800-818`). `rolloverSeason` later fills CPU teams to 22 with generic players (`lib/engine/season.ts:1694-1707`).

Reproduction: run the primary stress command and compare `coverage.cpuDraftPicks` with `coverage.cpuDraftPlayersAdded`.

Proposed fix: construct the drafted player for both paths and append it to `state.teams[pick.teamId].roster`; add a regression test that every completed CPU pick creates exactly one player on the selecting team.

### P0 — careers can become impossible at training camp

Impact: a valid long-running career can reach camp with no quarterback. The UI cannot create or sign one during camp, while camp validation requires one, permanently blocking progression.

Evidence: 107 of 200 strict 20-season careers stopped this way. Seed 81 reaches 2036 after nine completed seasons with 27 players, zero QBs, and one suggested cut, then throws `The camp roster has to land between 22 and 26, with a quarterback`. A separate first-year invalid-action probe also showed that unrestricted cap cuts can reduce the roster to 10; after free agency and the draft, camp had only 21 players and the same validation error. There is no camp action that can add the missing player.

Minimal reproduction:

```sh
AUDIT_SEED_START=81 AUDIT_CAREERS=1 AUDIT_SEASONS=10 \
  AUDIT_CONTINUATIONS=0 AUDIT_SERIALIZE_CAREERS=1 AUDIT_EXAMPLES=20 \
  npx vite-node --config vitest.config.ts scripts/audit-careers.ts
```

Affected logic: cap cuts have no roster floor (`lib/engine/season.ts:413-450`); `suggestedCuts` protects a QB only when one exists, and `doCamp` hard-requires 22–26 players plus a QB (`lib/engine/season.ts:909-936`). CPU rosters receive rollover fillers, but the user roster does not (`lib/engine/season.ts:1694-1707`).

Proposed fix: guarantee a replacement-level QB before camp or expose a camp emergency-signing action. Add the seed-81 sequence as a regression and assert that every camp state has at least one achievable valid submission.

### P1 — taking a new job resets the league calendar

Impact: after a firing in a future season, accepting another job starts a new 2027 league instead of preserving the career year and league state.

Evidence: a direct 2036 fired-state probe returns a new season with year 2027. `takeJob` calls `createSeason` instead of rolling the existing league forward (`lib/engine/career.ts:89-108`).

Proposed fix: retain the current league/team state, advance the year, then change the controlled team and job-specific meters. Add a test that a job accepted after year N starts in N+1 and preserves all other teams.

### P1 — the same contract can be restructured repeatedly

Impact: the cap screen allows one player to be restructured without limit in the same phase, creating an unrealistic cap escape and large future dead money.

Evidence: restructuring the same 45.5M contract ten times reduced its current charge to 1.3M and accumulated 44.2M future dead money. `doCap` applies the 30% reduction on every request and records no per-player guard (`lib/engine/season.ts:413-437`).

Proposed fix: track restructured player IDs for the season and reject subsequent attempts. Keep the existing arithmetic but add single-use and double-click regressions.

### P1 — accepted trades delete the outgoing player from the league

Impact: the user receives the offered player or pick, but the player sent away is not added to the receiving CPU team. This silently reduces the league player pool and breaks team ownership/history.

Evidence: a deterministic accepted-trade probe moved incoming player `00-0036898` to the user but found outgoing player `00-0039894` on zero teams. `applyOffer` removes the outgoing player, removes the incoming player from the CPU team, and adds the incoming player to the user, but never inserts the outgoing player on the CPU roster (`lib/engine/season.ts:624-639`).

Proposed fix: insert `sent` into `state.teams[offer.fromTeamId].roster`, preserving appropriate origin metadata. Extend the trade regression to assert exactly one owner for both players after acceptance.

### P1 — signing from free-agency wave one skips a candidate in wave two

Impact: after a signing, the remaining pool shrinks, but the next page still uses a fixed offset. One unsigned candidate per signing can be skipped and never shown.

Evidence: a deterministic probe signed wave-one player `00-0036900`. The original expected wave-two window began with `00-0037740`, but the actual wave began with the next player and never presented `00-0037740`. `buildBoard` rebuilds the now-smaller pool and slices it with `(wave - 1) * 4` (`lib/engine/season.ts:488-505`).

Proposed fix: persist a stable free-agent pool/order for the offseason, or page by unseen IDs rather than a mutable index. Add tests for zero through four signings before advancing the wave.

### P1 — rapid mobile taps can execute a different newly rendered action

Impact: a double tap can perform two decisions instead of one. Because the first tap immediately rerenders the page, the second tap may land on a different control occupying the same screen position, making irreversible roster and staffing choices without a deliberate selection.

Evidence from an isolated 400×742 Chrome mobile-emulation run:

- Double-tapping the owner decision both accepted the brief and hired the head coach that rendered under the second tap.
- Double-tapping one restructure applied the restructure twice, reducing Patrick Mahomes's charge from 45.5M to 22.3M.
- Double-tapping the first trade acceptance accepted two different offers; the second offer's headline replaced the first.
- Double-tapping the round-one prospect drafted both the round-one and round-two players.
- Double-tapping a weekly decision submitted the decision and then activated the newly positioned “Ask the wire” control. In local development this produced a gracefully handled narrative-endpoint 404 and the fallback message.

The season-creation double tap itself created only one season, and ordinary single taps worked throughout. This was browser emulation, not a physical touchscreen test.

Proposed fix: lock all actionable controls synchronously after the first activation, keep the submitted control in place until navigation settles, and add end-to-end double-tap tests across phase-changing actions. Destructive roster and draft choices should require an action-specific idempotency key or reducer guard, not only UI disabling.

### P2 — expired extra-pick records accumulate

Impact: old acquired picks stay in every subsequent save. They are ignored by current-year draft filtering, so no duplicate selections were observed, but career saves and state grow unnecessarily and stale data complicates future ownership logic.

Evidence: 3,420 stale-pick observations in a corrected 400-season continuation sample; the first example retained a 2028 second-round pick in the 2029 intro state. `makeDraftOrder` filters by year but neither consumes nor prunes `extraPicks` (`lib/engine/season.ts:725-745`, rollover at `lib/engine/season.ts:1645-1715`).

Proposed fix: remove current-year picks after building the order and prune any prior-year entries on rollover.

## Progression and regression behavior

Player development is implemented for both the human and CPU rosters at season rollover:

- Every rostered player ages one year, loses one contract year, and has injury status cleared.
- At age 25 or younger, a player below potential gains exactly +1 overall.
- At age 33 or older, a player loses exactly -2 overall, down to a 60 floor.
- At ages 30–32, a deterministic seeded roll has a 45% chance to subtract 1 overall, down to a 62 floor.
- Players are then removed when contract years are below zero, age is 39+, or overall is below 60.

This is in `lib/engine/season.ts:1645-1709`. Position, performance, playing time, coaching/staff development ratings, team results, and injuries do not affect development. There is no breakout or decline variance for players aged 26–29. Historical locked-rating teams with empty rosters adjust only their aggregate offense/defense ratings. Because CPU draft picks currently disappear, the formula technically covers CPU players but not their drafted prospects.

The local training-camp persistence fix does not alter development.

## Save, input, and browser results

- Added regression coverage for JSON round-trip/resume across all phases, including fired-state serialization.
- Repeated intro and camp submissions are rejected without mutating the accepted state.
- An accepted trade removes the outgoing player from the user roster and processes the incoming player and pick compensation exactly once; resubmitting the same offer is rejected. A separate audit probe confirms the outgoing player is not added to the CPU destination team.
- The local camp-selection fix persists checked cuts after a reload. This was verified in an isolated browser origin.
- The Turbopack development build rendered correctly at a 400×742 responsive viewport. A complete single season ran through setup, owner/staff decisions, cap, free agency, two accepted trades, all three draft rounds, camp, one played week, simulation, playoffs, and recap. A daily challenge also completed through its result card.
- Refresh persistence passed at the owner meeting, after editing the camp cut list, during week two with the week-one result intact, and on the completed daily result. Navigating from the active season to Daily and back to Desk also preserved the season phase and state.
- Camp cut controls were touch-accessible. An invalid 27-player selection disabled “Open the season”; restoring the saved cut enabled it. An unaffordable free-agent signing displayed “Not enough cap room” without mutating the phase.
- No application exception was observed. The only console error was the expected local-development 404 after the rapid-tap issue accidentally invoked the optional narrative rewrite endpoint; the UI handled it with its rule-based fallback message.
- The webpack fallback static export completed, but its CSS contains empty Tailwind theme/utility layers because this repository configures `@tailwindcss/turbopack` and no webpack/PostCSS Tailwind plugin. It is therefore a compilation fallback, not a deploy-ready visual artifact.

Before the repair pass, the 14 passing tests covered existing engine behavior plus JSON round-trips, repeated intro/camp rejection, and one-time processing of the tested trade action. The current 21-test suite adds regressions for CPU draft ownership, destination-side trade ownership, roster/QB recovery, legacy camp-save migration, one-time restructures, stable free-agent pagination, acquired-pick lifecycle, and future-year job continuity.

Mobile coverage used Chrome's 400×742 responsive emulation in an isolated local origin, not a physical phone. It now includes a full season, a daily challenge, refresh interruptions, navigation away/back, invalid input, and repeated taps across phase-changing controls. Hardware-specific touch behavior, mobile Safari, Android Chrome, orientation changes, screen-reader gestures, and poor-network recovery remain unverified.

## Verification commands

```sh
npm test
npm run lint
npx tsc --noEmit
npm run build
npm run build -- --webpack
```

Original audit results (superseded by the repair-verification section above where applicable):

- Tests: 14/14 passed across two files.
- Lint: passed.
- TypeScript: passed.
- Default Turbopack production build: blocked in this execution environment because its CSS worker could not bind an internal port (`Operation not permitted`), including on the single approved retry. This is an environment limitation; it does not establish a source build failure.
- Webpack fallback: passed and generated all 13 static pages, with the styling limitation described above.

## Remaining uncertainty

- Only 93 strict careers naturally reached 20 seasons because the zero-QB defect stopped the other 107. The 4,000 continuation seasons required audit-only fillers, so they demonstrate downstream invariants but not an unmodified end-to-end success rate.
- The audit did not purchase or bypass Career Pro. Career engine coverage was direct and local.
- The audit did not change production, push the branch, or fix unrelated findings.
