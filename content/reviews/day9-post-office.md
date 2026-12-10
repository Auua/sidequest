# AI cross-check: day9-post-office

prompt: content/REVIEWING.md · input: review/day9-post-office.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | arrive | 「開いている」 in reference to a shop or counter being open for business is read 「あいている」, not 「ひらいている」. | Update 読み for 開いている from ひらいている to あいている. |
| 2 | ticket_got | The queue number 47 on the ticket is read 「よんじゅうなな」, not 「よんなな」 (which also conflicts with 「よんじゅうななばん」 in the next node call). | Change 読み from ばんごうふだにはよんななとかいてあるそふぁにすわってよばれるのをまとう to ばんごうふだにはよんじゅうななとかいてあるそふぁにすわってよばれるのをまとう. |
| 3 | when (accept) | Because 何日 lacks a reading override, 何日ごろ normalises to なにひごろ instead of なんにちごろ, which causes kana input like 「なんにちごろつきますか」 to be rejected. | Add 何日→なんにち (or 何日ごろ→なんにちごろ) to readings overrides. |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-10 (gemini-3.8-flash)
- **#1 (arrive: 開いている read ひらいている): applied.** A counter that is open for business is あいている; `readings:` now has 開い → { reading: あい, base: 開く, baseReading: あく }, so the furigana, popup and card use 開く（あく）.
- **#2 (ticket_got: ４７ read よんなな): applied.** The bare number on the ticket is pinned to よんじゅうなな, matching ４７番 in the announcement.
- **#3 (when: 何日ごろ read なにひごろ, so kana input fails): applied.** 何日 → なんにち and the merged key 何日ごろ → なんにちごろ (kuromoji splits it as 何＋日ごろ); the test now types なんにちごろつきますか.
