# AI cross-check: day8-earthquake

prompt: content/REVIEWING.md · input: review/day8-earthquake.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-09 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | alert | The reading contains Arabic digits '5' and '3' instead of kana, which prevents proper furigana generation. | じしんじょうほうごじごろじしんがありましたしないのしんどさんこのじしんによるつなみのしんぱいはありません |
| 2 | checklist | The reading contains the Arabic digit '3' instead of kana, which prevents proper furigana generation. | ひじょうもちだしぶくろちぇっくりすとみずひとりいちにちさんりっとるたべものみっかぶんかいちゅうでんとうとでんちけいたいらじおすまほのじゅうでんきくすりげんきんこぜにもますくたおる |
| 3 | last | The reading contains the Arabic digit '6' instead of kana, which prevents proper furigana generation. | とけいをみるとまだろくじまえだったきょうはげつようびすこしやすんでからかいしゃにいくじゅんびをしよう |
| 4 | warn (accept) | Accepted answers do not include natural phrasing with 「乗らないで」 (such as 「エレベーターに乗らないでください」), even though the preceding node's hint explicitly rephrases the rule as 「エレベーターに乗らないで、階段を使ってください」. | Add patterns using 乗らない to the core list: エレベーターに乗らないでください, エレベーターには乗らないでください, エレベーターに乗らないでくださいね, エレベーターには乗らないでくださいね, 乗らないでください, エレベーターに乗らないほうがいいですよ, エレベーターには乗らないほうがいいですよ, 乗らないほうがいいですよ |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-09 (gemini-3.8-flash)
- **#1 (alert: digits 5 and 3), #2 (checklist: 3リットル), #3 (last: 6時): rejected.** Digits are left without furigana, as in the week-1 and week-2 news (news-day8 has the same 5時 and 震度3); the counter or word beside them carries the reading, and the warnings are justified in the quest's `readings:` comment. 4時／9時-style irregular readings do not occur.
- **#4 (warn: accept エレベーターに乗らないでください): applied.** The sign's hint paraphrases the rule with 乗らないで, and 乗る is the everyday verb for lifts. Added に／には乗らないでください(ね), 乗らないでください, 〜乗らないほうがいいですよ and 〜乗らないでくださいって書いてありましたよ to the core list (every prefix applies); a test case was added.

### Author self-check, 2026-12-09 (Claude)
- Every 読み cell and `(teach)` card in the export was read. Fixes:
  - 揺れている間／少しの間 were read ま: `間: あいだ`, pinned to 1215230 sense 2 as in news-day8.
  - 一度中を見て was read いちどちゅう: `中: なか` (every 中 in the quest is なか).
  - 一人一日 read いちにん: `一人: ひとり`; 一日 pinned いちにち (not ついたち); 三日分 read さんにちぶん: `三日: みっか`.
  - 階段で行ってください (warn accept) was read おこなって: `行っ: { reading: いっ, base: 行く }`.
  - 一つ下の階 read ひとつかのかい: the line now says 階段を下りて.
  - 貼り紙 showed "paper patch; sticker": pinned to 1427820 sense 2 ("notice; poster").
- Native-editor pass, facts matched to the day-8 news (5時ごろ, 震度3, no injuries or damage, trains briefly stopped and running again, the city's 非常持ち出し袋 request). For 震度3: the bed gives one lurch (ぐらっと, not ぐらぐら), nothing falls off the shelves, and 山口さん's dishes only rattle (カタカタ), which is how 震度3 is usually described. The lift sign is the permanent 地震や火事の時は… notice found in most Japanese blocks of flats, since a management company could not post a fresh sign minutes after a 5時 quake.
- warn: also accepts "the lift may have stopped" (エレベーターは止まっているかもしれません(よ), 止まるかもしれませんよ, 止まっていますよ). Lifts often stop by themselves after a quake, and 山口さん's reply fits these answers too.

### Post-review edits, 2026-12-09 (language review fix round 1, applied by Claude; no new Gemini run)
- Slip loops: the unsafe choice now goes to `protect_again` (only the two safe options) and the casual greeting to `greet_again` (only the two named greetings), as in day7-100yen.
- warn: also accepts the particle-less エレベーター使わないでください(ね)／エレベーター乗らないでください(ね); the sign quoted in the present (〜って書いてあります(よ)) as well as the past; 地震の時はエレベーターを使わないでください; 使わないでって書いてありましたよ; 使っちゃだめですよ; エレベーターはだめですよ; 階段を使ったほうがいいですよ; エレベーター使わないほうがいいですよ; 危ないです. 階段で行きましょう was replaced by 階段で行ったほうがいいですよ.
- buy: rebuilt as two grids (item phrases with and without を × 10 〜ておく plan forms incl. 買っておこうかな, 買っておきましょう, 買っておかなくちゃ), covering every missing checklist item (乾電池, 単三電池, タオル, マスク too), pairs in both orders and three-item lists; the cash answers are kept. The branch to `model` now takes every bare item (incl. タオル, 現金, 小銭), any pair, and 〜を買う／買わなきゃ／買っていこう.
- Wording: kit_ask 今 → さっき; thanks_wash 気をつけてくださって → 気にかけてくださって; stairs あ、そうでしたね → あ、そうですね; kit_reply option 2 and its hint now both say 引っ越しの時に用意した袋; the header comment no longer mentions a fallen book.
- 飲み水 (new in the buy answers) was read のみすい: pinned `飲み水: のみみず`.
