# Review: day239-proposal-review

prompt: content/REVIEWING.md · input: review/day239-proposal-review.md

No Gemini in Build 35: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Mon 26 July (ruling 2; C; news 239 熱中症警戒アラート, headline only). 25 nodes, no variants (the player polite; no first person but 私).
- **Story (rulings 1–2, Review Focus 1):** 部長 reads the 提案書（案） typed in on Tue 20 July (canon 233); he praises 一 and 二 (井上さん's 六十代・七十代 figure; 「もう一つの入り口」). 高橋さん brings 三 verbatim: 九月 設計 ／ 十月〜十一月 開発 ／ 十二月 公開 (time goes on tying the reception screen to phone booking, canon 227). 部長 sets 四 verbatim: 開発費 二百八十万円（税別）, 保守 月三万円（税別）. He tells the player to make the 見積書 tomorrow, he checks it before it goes out, and nothing is said to the client yet. Nothing is promised.
- **Opening:** 部長 asks about the 花火 first (canon 236: 月曜日に、話を聞かせてくれ); both replies fine.
- **Slip:** c_sched option 3 (「十二月一日　公開」 with the exact day) → buchou_slip (a date becomes a promise; 「十二月　公開（予定）」) → c_sched_again (two options). Hedged etiquette note.
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-wa-dou-deshou-ka: n_ask_kaki (the player, quoted in narration: 「…という書き方は、どうでしょうか」 — asking a superior's view), takahashi_dec (高橋さん to 部長: 公開の時期ですけど、十二月はどうでしょうか — a soft suggestion). New vs day52/day191 (to and from the client): inside the team, about one's own document.
  - g-ba-ii-desuka: n_hiyou (費用のところは、何と書けばいいですか), n_zeibetsu (「税別」は、どこに書けばいいですか). New vs day31/day48 (おばあちゃん and her phone): a junior asking her boss how to fill in a document.
- The player's two questions are quoted in narration (as day29 and day191 do), so the target sits on a node's own text.
- Pins: まとまる 1611640/3, 言葉 1264540/2, 見積書 1259800 (merged reading みつもりしょ); glosses 熱中症警戒アラート, 税別. Readings: the months, the amounts (二百八十万円, 月三万円 つきさんまんえん, 三万円), 十二月一日 じゅうにがつついたち, the section numbers 一〜四.
- validate warnings kept: 熱中症警戒アラート, 税別 (glossed), merged amounts and date (not taught), せる in 聞かせて／読ませて (causative, not taught).
- No typed node (the plan row is C only), so no answer probe. Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. Costs set only by 部長 (二百八十万円, 月三万円, 税別); 十二月 公開（予定） with no date, so nothing is promised. Set `review: ai-checked`.
