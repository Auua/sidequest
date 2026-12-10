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

### Edits after the language review (2026-12-10, no new Gemini run)
- Important 1: arrive / mask_again now show the bedtime cough (ゆうべも、寝るときに咳が出て、あまり眠れなかった), so cough's 寝るとき answer is set up.
- Important 2: reception accepts 〜て来ました／来たんですが, 咳と熱, 診てほしいんですが, 診察お願いします, 風邪ひいたみたいです (pin ひく → 1169250 so 引いた also counts), and a 昨日から／昨日の夜から lead grid.
- Important 3: ask_rest rebuilt as a stems × endings grid (いいですか／いいでしょうか／良いですか／良いでしょうか／よろしいですか(でしょうか)／いい), a lead grid on the commonest questions, and a list with 〜てもいいですか, 行けますか and ほう／方 pairs. 良い and 方 are written by hand (engine gap: the dictionary does not offer them for いい／ほう; left to the final engine review).
- Important 4: since accepts ぐらい／くらい, 〜から痛いです／痛くて, 昨日です.
- Important 5: form_symptom accepts the throat in any position (a 喉の痛み lead grid, 頭痛／咳 first); lists without the throat (頭痛、熱, 咳…) branch to form_more.
- Important 6: report accepts 〜だそうです, ただの風邪でした, more greeting + result leads, and a Monday mention as a second sentence.
- Minor 7: card adds 顔認証; the note names マイナ保険証 or 資格確認書. Minor 8: rx adds 熱が下がらないときや、つらくなったときは、また来てくださいね (g-toki taught there). Minor 9: called / wait use a small room for patients with a fever. Minor 10: ask_rest's text asks 家でどうしたらいいかなど… and carries the g-tara-ii-desuka teach (the card sentence now shows the question form); rest no longer teaches it. Minor 11: ご記入が終わりましたら、受付までお持ちください. Minor 12: point_throat のどの、どのあたりが痛みますか. Minor 13: two-time cough answers and 〜ことが多いです. Minor 14: form_temp 三十八度四分 (（） in typed answers is an engine note).
- Probed with the real dictionary (scratchpad probe14fix2.mts, built on the reviewer's probe14r-dict.mts): every reject in the review is now accepted; bare はい etc. still rejected.
