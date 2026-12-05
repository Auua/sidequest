# AI cross-check: news-day6

prompt: content/REVIEWING.md · input: review/news-day6.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | 1 | The reading contains the digit '8' instead of kana, which causes a dictionary warning and prevents proper furigana generation. | しのどうぶつえんではちがつにぱんだのあかちゃんがうまれました |
| 2 | 2 | The reading contains the digit '8' instead of kana, which causes a dictionary warning and prevents proper furigana generation. | あかちゃんはげんきにそだってたいじゅうははちきろぐらいになりました |
| 3 | 4 | The reading contains the digits '10' and '3' instead of kana, which causes dictionary warnings and prevents proper furigana generation. | じかんはごぜんじゅうじからごごさんじまでです |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-05 (gemini-3.8-flash)
- **#1–#3 (sentences 1, 2, 4, digits 8 / 10 / 3 in the reading): rejected.** Arabic digits are left without furigana, as in real easy-news articles, and the counter after them (度, 月, キロ, 時, 万, 個, 日) carries the reading and the word card. The digit warnings are justified in a YAML comment above `source:`.

### Author self-check, 2026-12-05 (Claude)
- Every 読み line in the export was read. Fixes: 月 read つき → `月: がつ`; 動物園 split into 動物＋園 → merged with `動物園: どうぶつえん` (JMdict 1451490 "zoo"); キロ pinned to sense 2 ("kilogram"), not the prefix "kilo-".
- Continuity: the cub was born in August and goes on show from today (Sat 5 Dec), 10:00–15:00. This lets the day-6 zoo path (昼 slot) actually see the cub, and lets ハルト already know about the cub on day 5's LINE. A cub of about four months weighing about 8 kg is realistic.
- Native-editor pass: です／ます, short sentences, one staff quote; the zoo is 市の動物園 (places.yaml), no animal or keeper names.
