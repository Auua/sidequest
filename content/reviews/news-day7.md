# AI cross-check: news-day7

prompt: content/REVIEWING.md · input: review/news-day7.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | 2 | The reading contains the Arabic numeral '5' instead of kana, which prevents furigana alignment and triggers a validator warning. | えきまえのきにごまんこのあおとしろのらいとがつきます |
| 2 | 3 | The reading contains Arabic numerals '5' and '11' instead of kana. | じかんはまいにちごごごじからじゅういちじまでです |
| 3 | 4 | The reading contains Arabic numerals '12' and '25' instead of kana. | いるみねーしょんはじゅうにがつにじゅうごにちまでつづきます |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-05 (gemini-3.8-flash)
- **#1–#3 (sentences 2–4, digits 5 / 11 / 12 / 25 in the reading): rejected.** Arabic digits are left without furigana, as in real easy-news articles, and the counter after them (万, 個, 時, 月, 日) carries the reading and the word card. The digit warnings are justified in a YAML comment above `source:`.

### Author self-check, 2026-12-05 (Claude)
- Every 読み line in the export was read. Fixes: 月 read つき → `月: がつ`; 日 (25日) showed "Sunday" → pinned to 2083100 sense 2 ("nth day (of the month)"). つきます is 点く "to be lit" (1441400), as meant.
- Continuity: Sunday 6 Dec, lit from this evening, daily 17:00–23:00 until 25 Dec. This leaves room for the outline's day-24 news (record visitors at the station lights, 23 Dec). 駅前 is the game's station square.
- Native-editor pass: です／ます, four short sentences, no 〜によると／〜そうです needed for an announcement.
