# AI cross-check: news-day15

prompt: content/REVIEWING.md · input: review/news-day15.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | 1 | The reading contains the digits '8' and '2' instead of kana, triggering dictionary validation warnings. | きのうのよるはちじごろえきのちかくのおおどおりでくるまにだいがぶつかるじこがありました |
| 2 | 4 | The reading contains the digit '2' instead of kana. | このじこでおおどおりはにじかんぐらいとおれませんでした |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-19 (gemini-3.8-flash)
- **#1–#2 (sentences 1 and 4, digits 8 / 2 in the reading): rejected.** Arabic digits are left without furigana, as in real easy-news articles and in the week-1/2 news; the counter beside them carries the reading and the word. The digit warnings are justified in a YAML comment above `readings:`.

### Author self-check, 2026-12-19 (Claude, Opus language review)
- Every 読み line in the export was read: no wrong readings. 通れませんでした gets the potential pin used in news-day14 (`通れ` → base 通る); によると merged as in earlier news.
- Popup senses checked against the real JMdict, pinned: 台 counter for vehicles (1412560 s4), 運転 driving (s2), 軽いけが minor (1252560 s3), スピードを出す (1338180 s6), 〜すぎる too much (1195970 s6), hearsay そう (1006650 s2), スピードを落とす lessen (1589260 s4).
- Timing: Monday 14 Dec; the crash was Sunday night 8時; December is year-end traffic-safety season, so the police appeal fits. Calm and short: one minor injury.
- Native-editor pass: five sentences, です／ます; the quote was one sentence (年末は車が多くなるので、…) to keep the item at five sentences.

### Post-review edits, 2026-12-19 (language review round 1, no new Gemini run)
- 出す (スピードを出す): sense-6 pin replaced by an authored gloss "to speed; to go fast"; no JMdict sense fits. The resulting "not in dictionary" warning is justified in a YAML comment.
