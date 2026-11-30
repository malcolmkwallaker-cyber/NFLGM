# Synthetic Career performance baseline

Measured 2026-11-30 on local commits `b62fc44` and `dc503cf`. This is a synthetic diagnostic baseline for tracker item #92, not a claim about every possible extension, browser, or multi-tab session.

## Method

- Created a new deterministic Chicago Career with seed `9200`; no player save or production data was read.
- Completed ten consecutive seasons through the engine's normal deterministic `simulateUntil(..., "recap")` and `advanceCareer` entry points in one Node process.
- Recorded elapsed time, serialized Career size, V8 heap used and process RSS after each recap.
- Did not force garbage collection, drive the React/browser UI, retain DOM nodes, or simulate an OS-suspended tab. Heap and RSS are therefore high-water observations, not retained-heap attribution.

## Results

| Season | Simulation ms | History rows | Serialized bytes | Heap used | RSS |
|---:|---:|---:|---:|---:|---:|
| 1 | 341 | 0 | 241,065 | 33,294,232 | 190,074,880 |
| 2 | 156 | 1 | 271,998 | 35,986,560 | 190,328,832 |
| 3 | 159 | 2 | 270,064 | 37,787,720 | 191,660,032 |
| 4 | 152 | 3 | 265,183 | 40,157,304 | 191,553,536 |
| 5 | 140 | 4 | 265,489 | 38,903,872 | 191,680,512 |
| 6 | 140 | 5 | 271,855 | 38,623,544 | 192,458,752 |
| 7 | 215 | 6 | 275,762 | 43,157,840 | 192,741,376 |
| 8 | 147 | 7 | 273,108 | 44,190,064 | 192,638,976 |
| 9 | 158 | 8 | 278,542 | 48,657,856 | 194,314,240 |
| 10 | 213 | 9 | 282,469 | 52,020,704 | 221,319,168 |

Total engine time was 1,849 ms. After the cold first run, individual seasons stayed between 140 and 215 ms. Serialized state grew from 241,065 to 282,469 bytes (17.2%) while nine immutable history summaries accumulated. Unforced heap rose by 18.7 MB and RSS rose by 31.2 MB, with most of the RSS jump appearing at season ten; this run cannot distinguish live retention from V8 allocation/GC behavior.

## Production-browser retained-state check

The same deterministic saves were loaded through the production-built `/play/` entry point in clean Chromium contexts at seasons 1, 5 and 10. Before each measurement Chrome's heap collector was invoked; the page was then reloaded with the next synthetic checkpoint. Heap snapshots, DOM counters, listener counts, and page errors were recorded at 320x720 and 1365x900. No player or production save was used.

| Viewport | Season | JS heap used | Documents | DOM nodes | Listeners | Snapshot `detachedness` rows | Names containing “detached” |
|---|---:|---:|---:|---:|---:|---:|---:|
| 320x720 | 1 | 5,653,924 | 1 | 1,016 | 366 | 887 | 15 |
| 320x720 | 5 | 5,839,172 | 1 | 1,024 | 365 | 854 | 15 |
| 320x720 | 10 | 5,822,228 | 1 | 1,002 | 364 | 829 | 15 |
| 1365x900 | 1 | 5,579,576 | 1 | 1,016 | 366 | 842 | 16 |
| 1365x900 | 5 | 5,687,040 | 1 | 1,024 | 365 | 851 | 16 |
| 1365x900 | 10 | 5,769,296 | 1 | 1,002 | 364 | 827 | 16 |

After explicit GC, season 10 retained 168 KB more JS heap than season 1 on desktop (3.0%) and 168 KB more on phone (3.0%). Documents stayed at one; DOM nodes ended 14 below the first checkpoint; listeners ended two below it. The raw heap-snapshot `detachedness` field is not itself a detached-DOM-node count, so it is reported rather than relabeled. Both that field and the much narrower name heuristic were flat-to-lower rather than increasing with Career length. All six loads produced zero page errors.

This closes the requested ten-season synthetic browser baseline: it found no Career-length-correlated retained DOM/listener growth and therefore supports no evidence-backed leak fix. It does not cover third-party browser extensions, concurrent tabs, physical-device memory pressure, or a session left mounted without checkpoint reloads; those remain limits of this measurement, not known product defects.
