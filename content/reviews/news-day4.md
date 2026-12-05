# AI cross-check: news-day4

prompt: content/REVIEWING.md · input: review/news-day4.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | 2 | The reading contains the digit '1' instead of kana, triggering the dictionary validator warning. | どようびとにちようびのあさはきおんがいちどぐらいまでさがります |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-05 (gemini-3.8-flash)
- **#1 (sentence 2, digit 1 in the reading): rejected.** Arabic digits are left without furigana, as in real easy-news articles, and the counter after them (度, 月, キロ, 時, 万, 個, 日) carries the reading and the word card. The digit warnings are justified in a YAML comment above `source:`.

### Author self-check, 2026-12-05 (Claude)
- Every 読み line in the export was read. Pins: に＋よる＋と merged into によると (JMdict 1009670 "according to", not 依る "to be due to"); hearsay そう pinned to 1006650 sense 2 ("people say that; I hear that"), not "appearing that"; あまり pinned to sense 2 ("(not) very"), not "remainder".
- Native-editor pass: plain です／ます easy-news register, one 〜によると and one 〜そうです. Facts: Thursday 3 Dec, cold wave this weekend (Sat 5 / Sun 6 Dec), consistent with the day-6 outing and the day-7 evening illuminations. The headline uses 〜くなります, the day-4 konbini grammar.
