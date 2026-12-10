# AI cross-check: day12-sato-soup

prompt: content/REVIEWING.md · input: review/day12-sato-soup.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | mom_ask | The reading (読み) for 「一人だと」 is given as いちにんだと, but 「一人」 meaning 'on one's own / alone' must be read ひとり. | ごはんちゃんとたべてるひとりだとつくるのもたいへんでしょう |

## Decisions

- 2026-12-10 #1 (mom_ask 一人だと read いちにん): applied. Added `一人: ひとり` to `readings:`; the export now reads ひとりだと. Every other line's reading was rechecked in the export (３７．４度, ４分 よんぶ, お隣さん おとなりさん, 山口 やまぐち, お互い様, LINE らいん): all correct.
- Author's own pass while deciding (not a Gemini finding): dropped the fever prefix はい、少し。 (it produced はい、少し。少し下がりました); はい、少し／ええ、少し stay as plain answers.
