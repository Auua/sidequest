# Review: day132-reception-desk

prompt: content/REVIEWING.md · input: review/day132-reception-desk.md

No Gemini in Build 19: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, away `wedding-hall` 昼 (ruling 10; C T). The drive (十時; 母 drives, 父 passenger seat, おばあちゃん in the back), the hotel at 十時半, 恵子おばさん, the bride's-side 受付, the 芳名帳, the cloakroom, the 席次表, 翔太くん. 26 nodes, 25 teach words. All authored.
- Review g-tokubetsu-kenjougo on every path: `name` (新婦のいとこの{player}と申します — her own words shown as narration so the card has them), `azukari` (お預かりいたします), `seating` (ご案内に参ります); one keiko_reply option also has 参りました. Ruling 10's 「名古屋から参りました」 is not used: she comes from her own town (unnamed in canon), so 参りました is tied to "last night's shinkansen". Review g-donna-ni-temo: `mama_fukusa` (どんなに混んでいても), `sign` (どんなに緊張していても).
- Etiquette: fukusa option 3 (the bundle, still wrapped, with one hand) → fukusa_slip → fukusa_again.
- Typed `greet_q`: 本日は／この度は（誠に）おめでとうございます, ご結婚おめでとうございます, with a short follow-up. Bare おめでとう is rejected (wrong register at a stranger's desk). Typed `cloak_q`: クロークはどちら／どこですか and 上着を預けたいんですが family in one list (both natural, same reply). Probe (real JMdict): 46 answers, 0 mismatches. Known gap: an all-kana noun (うわぎをあずけたいんですが) does not match (AUTHORING: kana nouns split badly).
- New canon: おばあちゃん's pale purple kimono, 恵子おばさん's 留袖, the desk run by 美咲ちゃん's colleagues from 名古屋, the third-floor chapel, the cloakroom by the lift, her seat by 翔太くん; 翔太くん's 「絶対泣かない」 line sets up day132-family-table's はずがない.
- Pins: 混む 2849867, 札 1298970/3 (+ reading ふだ), 確か 1596930/1, 係 1589840/1, 薄い 1475480/2, ご祝儀 1337420/2 (merged ごしゅうぎ).

## Claude review (2026-12-25)

- `sign`: she writes her own address (the town she lives in) in the 芳名帳, not the 実家 one → 「今住んでいる町の住所と」.
Set `review: ai-checked`.
- Controller (week19): reception-desk `sign` also hands in the day-130 メッセージカード (en fixed to her own address); wedding `speech_end` adds 拓也さんへの一言 and 簡単ではございますが to match the day-130 draft.
