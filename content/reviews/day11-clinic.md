# AI cross-check: day11-clinic

prompt: content/REVIEWING.md · input: review/day11-clinic.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | form | The reading column contains raw circled number symbols (①, ②, ③, ④) instead of hiragana. | もんしんひょういちきょうはどうされましたかしょうじょうにねつはありますかないあるどさんいまのんでいるくすりはありますかよんあれるぎーはありますか |
| 2 | form_symptom | The reading column contains the symbol ① instead of hiragana いち. | いちにいまでのしょうじょうをかこう |
| 3 | form_temp | The reading column contains the symbol ② instead of hiragana に. | にはねつけさはかったときはさんじゅうはちてんよんどだった |

## Decisions

- 2026-12-10 #1 (form: ①–④ left as symbols in the reading): **applied.** Added `readings:` pins ①→いち, ②→に, ③→さん, ④→よん, so the reading (and TTS) says the numbers. The validator still warns that ①–④ are not in the dictionary (they are numbering, not words); the warning is noted in the quest header.
- 2026-12-10 #2 (form_symptom: ①): **applied** by the same pin.
- 2026-12-10 #3 (form_temp: ②): **applied** by the same pin.

### Edits after the Gemini run (author's own read, no new run)
- card: the narration no longer says "when I said it was my first visit" (a player may only have said 熱があって).
- form_symptom: answers without the throat (熱, 風邪, 熱、頭痛…) branch to form_more, where she adds it, so the doctor's 熱と、のどの痛みですね follows on every path.
- monshin 書けましたら → 書き終わりましたら; rest reworded to 二、三日はお仕事を休んで、家でゆっくりしたらいいですよ; the etiquette note's doubled 時 removed.
