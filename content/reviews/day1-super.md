# AI cross-check: day1-super

prompt: content/REVIEWING.md · input: review/day1-super.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

Before the run below, one attempt on 2026-11-29 failed: no model in the chain answered (429 quota or rate limit on both Flash models, 404 on the lite model).

## Gemini run 2026-11-29 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | meat_order (accept) | Missing common phrasing '〜でお願いします' (e.g. 豚肉200グラムでお願いします / 豚肉を200グラムでお願いします). | Add '豚肉２００グラムでお願いします', '豚肉を２００グラムでお願いします', '豚肉の薄切りを２００グラムでお願いします', '豚肉の薄切り２００グラムでお願いします' to the accepted inputs list. |
| 2 | meat_weigh (accept, branch 1) | Missing direct natural requests to reduce the amount without the adverb '少し' or 'もう少し' (e.g. 減らしてください, 減らしてもらえますか, 減らしていただけますか). | Add '減らしてください', '減らしてもらえますか', '減らしていただけますか', '減らしてもらってもいいですか' to the branch 1 accepted inputs list. |

## Decisions

Decided by the implementer (Claude), 2026-11-29.

- **2026-11-29 #1 (meat_order, 〜でお願いします):** applied. Added 豚肉２００グラムでお願いします, 豚肉を２００グラムでお願いします, 豚肉の薄切りを２００グラムでお願いします and 豚肉の薄切り２００グラムでお願いします.
- **2026-11-29 #2 (meat_weigh branch, 減らして without 少し):** applied. Added 減らしてください, 減らしてもらえますか, すみません、減らしてもらえますか, 減らしていただけますか and 減らしてもらってもいいですか to the "less, please" branch.

With both findings applied: `review: ai-checked`.

### Author self-check, 2026-11-29 (Claude, before the Gemini run)
- Every 読み cell in the export and a dump of every hint, option, etiquette and accepted-answer reading were read. Fixes:
  - Number + counter pairs: 1本 was read いちほん, 3本 さんほん, 1個 いちこ, 200グラム に・ぜろ・ぜろグラム, 215グラム, 202グラム and 200ｇ digit by digit, 1パック いちパック. Each one now has a `readings` entry (いっぽん, さんぼん, いっこ, にひゃくグラム, にひゃくじゅうごグラム, にひゃくにグラム, にひゃくグラム, ひとパック), and the tests assert them. 3個 (さんこ), 3番 (さんばん), 1枚 (いちまい) and 0枚 (ぜろまい) were already right.
  - 方 in 「ご購入の方」 (customers) was read ほう. Fixed with `方: かた`. The quest has no ほう 方.
  - 日本 was read にっぽん in the enter note. Fixed with `日本: にほん`.
  - 「〜入り」 alone in the veg note was read はいり. The note now says 「３本入り」, which reads いり.
  - Merged for the popup: 晩ご飯 (the teach word failed otherwise), 品出し, 袋詰め, レジ袋, セルフレジ.
- The merged counter words have no JMdict entry, so validate warns "not in dictionary" for 200グラム, 215グラム, 202グラム, 200ｇ and 1パック. These are kept, as for the konbini prices: the furigana is correct and only the popup is missing. The counters are taught through the g-counters grammar note instead of as word cards.
- Accept lists, per the variants checklist:
  - ありがとうございます alone (aisle) and いいです alone (meat_weigh) are in neither list, because they are ambiguous. YAML comments explain why, and the tests assert that both are rejected.
  - 「２００グラムください」 without the meat is rejected, because it doesn't say what to weigh.
  - The self-checkout line now says 「枚数をお選びください」, which is the usual machine wording. It was changed after the export that Gemini saw.


### Code review round 1 (controller, 2026-11-29): outcome
These came from the controller's code review, not from Gemini. All items were applied, and Gemini was not re-run.
- **eggs_where:** added 卵どこにありますか, すみません、卵どこにありますか, 卵はどこでしょうか, すみません、卵はどこでしょうか, 卵売り場はどこにありますか, 卵はどこで売っていますか, 玉子はどこですか and 玉子はどこにありますか.
- **meat_order:** added 豚肉の薄切りを２００グラム, 豚肉２００グラム, ２００グラムの豚肉をください, 豚肉２００ｇください and 豚肉の薄切りを２００ｇください.
- **meat_weigh:**
  - Added to the base list: はい、結構です.
  - Added to the "less" branch: もう少し減らしてください, すみません、２００グラムにしてください, ２００グラムにしてもらえませんか and 少なめにしてください.
- **M2:** the eggs note now says 「１パック」は「ひとパック」とも「いちパック」とも読みます.
- **M3:** 精肉 is now explained as 食べるために切り分けた生の肉（牛・豚・鶏など）. Added `鶏: とり`, because it was read にわとり.
- **M4:** the meat_order note now gives the pattern 「物＋を＋数＋助数詞＋ください」.
- **M5:** g-counters now says 重さは単位の「〜グラム」を使います.
- **M6:** pudding continuity. pudding_have now says the pudding was kept in the office fridge and brought along on the way home: 「朝コンビニで買ったプリンを、まだ食べていなかった。会社の冷蔵庫に入れておいて、帰りに持ってきたんだ。」 This fits the konbini (for after work) and the office (田中先輩 sees it in the bag at lunch).
- **M7:** the self-checkout line now says 「商品のバーコードをスキャンしてください。」. The teach word is スキャン instead of 読み取る.
- **M8:** skipped. The aisle accept list already covers the natural "I'll go myself" replies; ambiguous ones stay out on purpose.

### Controller ruling R22 (2026-11-29): outcome
A teach word must now be in the node's own text, because the review card's sentence is that text.
- eggs_where: どこ is no longer taught.
- staffed: 枚 is no longer taught.
- pack: the text now has 「次は袋詰めだ。」 so 袋詰め can be taught there (en updated). 詰める is no longer taught.
- The pack edit has not had an AI pass yet.
