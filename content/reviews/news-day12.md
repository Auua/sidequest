# AI cross-check: news-day12

prompt: content/REVIEWING.md · input: review/news-day12.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-09 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | 3 | The reading contains the digit '7' instead of kana, causing a validator warning. | いっとうはななおくえんです |
| 2 | 5 | The reading contains the digits '12' and '23' instead of kana, causing validator warnings. | たからくじはじゅうにがつにじゅうさんにちまでうっています |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-09 (gemini-3.8-flash)
- **#1–#2 (sentences 3 and 5, digits 7 / 12 / 23 in the reading): rejected.** Arabic digits are left without furigana, as in real easy-news articles and the week-1 news; 億, 月 and 日 carry the reading and the word. Justified in a YAML comment.

### Author self-check, 2026-12-09 (Claude)
- Every 読み line in the export was read. Fixes: 12月 read つき → `月: がつ`; 日 (23日) pinned to "nth day (of the month)" as in news-day7; 当たる pinned to 1448810 sense 5 ("to be selected (in a lottery); to win"), not "to be hit". 一等 is written in kanji so it reads いっとう.
- Continuity: Friday 11 Dec; sales start today with a queue at the 駅前 売り場, on sale until 23 Dec (the draw is on 31 Dec in real life; not stated). 一等 7億円 is fictional for the game.
- Native-editor pass: five sentences; the queuer's 今年こそ当たってほしいです is natural spoken hope; 売っています for "on sale" is plain easy-news style. Trimmed from six sentences (dropped 毎年ここで買っています) to keep 3–5.

### Post-review edits, 2026-12-09 (language review, no new Gemini run)
- 年末ジャンボ really goes on sale in late November, so "sales start 11 Dec" was wrong. The item is now about the last-week rush: headline 「年末ジャンボ宝くじを買う人が増えています」, sentence 1 「年末ジャンボ宝くじの販売が、あと一週間ぐらいで終わります。」, last sentence 「宝くじは12月18日まで買うことができます。」. The 駅前 queue stays. `en` was updated; `一週間: いっしゅうかん` was pinned as in news-day13.
- The self-check's continuity line above (sales start today, on sale until 23 Dec) is superseded by this edit.
