# AI cross-check: day1-morning

prompt: content/REVIEWING.md · input: review/day1-morning.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-11-29 (gemini-flash-latest)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | sato_last | The reading override in the header is defined as '気をつけて→きをつけて', but this line uses 'お気をつけて。'. The morphological analyzer splits this into 'お気' + 'を' + 'つけて', triggering a dictionary warning for 'お気'. | Change the reading override from '気をつけて→きをつけて' to 'お気をつけて→おきをつけて'. |

## Gemini run 2026-11-29 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (request timed out.).

(no findings)

## Decisions

Decided by the implementer (Claude), 2026-11-29.

| # | decision | reason |
| --- | --- | --- |
| 2026-11-29 #1 | **Not applied.** | Already tried during writing: with the override `お気をつけて→おきをつけて` the merged word is looked up as お気をつけて, which JMdict does not have either, so the warning only moves from "お気" to "お気をつけて". The furigana (おきをつけて) is correct either way; only the popup for お気 is missing. Kept the Tatoeba line verbatim and justified the warning in a YAML comment on `sato_last`. |

Gemini found no problems with naturalness, politeness, readings, etiquette accuracy, hint consistency or accepted answers.

### Notes on the run
- The first attempt (two tries, before the choice-node rework below) failed with 503 from the API; the second run succeeded on its first try but took about 12 minutes. The prompt is about 68 KB because `review/day1-morning.md` repeats the same table for all four profiles.
- The reviewed version already included the author's own fixes from the browser playthrough: each NPC line that the player answers is now the `text` of the choice node itself (speaker `sato`), so her line stays on screen while the options are shown (before, the options appeared with no prompt).

### Round 1: edits from the code review (not from Gemini; re-checked by the 2026-11-29 gemini-3.5-flash run below)
- `sato_bye`: accept list now covers はい、行ってまいります, ありがとうございます、行ってきます／行ってまいります; kana-only duplicates dropped (matched through readings).
- `sato_crows`: opener 「それがね、」 → 「そうそう、」 and 出した → 出しちゃった; note and en updated.
- `sato_weather` option 2: 「もうすぐ十二月ですからね」 (pinned the in-game date) → 「すっかり冬ですね」.
- `sato_rule2`: 八時 → ８時 to match the calendar.
- New narration node `head_out` 「「行ってきます」と軽く頭を下げて、ゴミ置き場を離れた。」 carries the teach for 行ってきます, so its review card has a real sentence with furigana (it was taught from the input's accept list before).


### Re-run 2026-11-29 (gemini-3.5-flash, Interactions API)
The edited morning quest (the round 1 changes above, which had not had an AI pass yet) was re-reviewed by gemini-3.5-flash, a full Flash model; gemini-3.8-flash timed out first. It returned **no findings**, so nothing needed deciding. The quest stays `review: ai-checked`, now covering the round 1 edits too.

### Controller ruling R22 (2026-11-29): outcome
A teach word must now be in the node's own text, because the review card's sentence is that text.
- greet: おはようございます moved to sato_hello (佐藤さん: 「あら、{player}さん。おはようございます。」).
- No text changed.
