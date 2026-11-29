# AI cross-check: day1-morning

model: gemini-flash-latest · date: 2026-11-29 · prompt: content/REVIEWING.md · input: review/day1-morning.md

Findings are suggestions only; each one is decided under **Decisions** below.

## Findings

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | sato_last | The reading override in the header is defined as '気をつけて→きをつけて', but this line uses 'お気をつけて。'. The morphological analyzer splits this into 'お気' + 'を' + 'つけて', triggering a dictionary warning for 'お気'. | Change the reading override from '気をつけて→きをつけて' to 'お気をつけて→おきをつけて'. |

## Decisions

Decided by the implementer (Claude), 2026-11-29.

| # | decision | reason |
| --- | --- | --- |
| 1 | **Not applied.** | Already tried during writing: with the override `お気をつけて→おきをつけて` the merged word is looked up as お気をつけて, which JMdict does not have either, so the warning only moves from "お気" to "お気をつけて". The furigana (おきをつけて) is correct either way; only the popup for お気 is missing. Kept the Tatoeba line verbatim and justified the warning in a YAML comment on `sato_last`. |

Gemini found no problems with naturalness, politeness, readings, etiquette accuracy, hint consistency or accepted answers.

### Notes on the run
- The first attempt (two tries, before the choice-node rework below) failed with 503 from the API; the second run succeeded on its first try but took about 12 minutes. The prompt is about 68 KB because `review/day1-morning.md` repeats the same table for all four profiles.
- The reviewed version already included the author's own fixes from the browser playthrough: each NPC line that the player answers is now the `text` of the choice node itself (speaker `sato`), so her line stays on screen while the options are shown (before, the options appeared with no prompt).
