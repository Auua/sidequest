# AI cross-check: news-day10

prompt: content/REVIEWING.md · input: review/news-day10.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-09 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | 2 | The reading contains the digit '2' instead of hiragana 'に', triggering a validator warning and preventing proper furigana generation. | しによるとせんしゅういんふるえんざになったひとはそのまえのしゅうのにばいになりました |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-09 (gemini-3.8-flash)
- **#1 (sentence 2, digit 2 in 2倍): rejected.** Arabic digits are left without furigana, as in real easy-news articles and the week-1 news; 倍 carries the word. Justified in a YAML comment.

### Author self-check, 2026-12-09 (Claude)
- Every 読み line in the export was read; all readings correct. Pins: によると merged and pinned as in news-day4/5; はやる → 1552310 sense 2 (流行る "to spread widely (disease)"), not 逸る.
- Continuity: Wednesday 9 Dec; flu season started earlier than usual, cases doubled week on week. Advice stays at what a city notice says (wash hands, rest at home with a fever), per the plan's health rule. Sets up day10-sore-throat and day11's clinic.
- Native-editor pass: です／ます, four sentences; 無理をしないで、家でゆっくり休んでください is standard public-health wording.

### Post-review edits, 2026-12-09 (language review, no new Gemini run)
- Sentence 2 → 「先週インフルエンザになった人の数は、その前の週の2倍でした。」 (the count doubled, not the people); 数 pinned to 1580820 かず "number".
