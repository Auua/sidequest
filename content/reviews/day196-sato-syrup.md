# Review: day196-sato-syrup

prompt: content/REVIEWING.md · input: review/day196-sato-syrup.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; 夕方 五時 at ３０６, Sun 13 June, heavy rain (news 196) (ruling 8; C T). 28 nodes, 20 teach words; one variant (ren_hi: お兄ちゃん for male players), which carries no target.
- Early taste (plan ruling; canon 181/188): eight days after 5 June; the 氷砂糖 nearly all dissolved, a few small pieces at the bottom, the ume wrinkled and floating; 佐藤さん: まだ少し早いのよ — properly you wait two or three more days after the sugar has gone (so both jars, made the same day, are finished about 15–16 June). A dry ladle (water makes it mouldy).
- Ratio (chosen, recorded): syrup one to cold water four (うちの割合). Typed ratio_q: 五十ミリリットル of syrup measured → 二百ミリリットル (also ミリ, cc, digits, ぐらい／くらい, and シロップの四倍 / 四倍 with digits). I avoided 「四倍に薄める」 in the text because it is read both as 1:3 and 1:4. Probe with the real dictionary: 50 answers (38 right, 12 wrong incl. 百五十, 五十, 四百, 二倍, 三倍), 0 misses after adding the digit 4倍 forms and the ぐらい／くらい grid (4倍 with digits is not derived from 四倍).
- Soda: 佐藤さん drinks it with 炭酸水 in summer. Slip: c_offer option 2 (蓮くん、シュワシュワのほうも、飲んでみる？ — straight to the child) → slip_reply (he hides behind 中島さん) → c_offer_again (both ask 中島さん). 中島さん: 蓮 is a 怖がり; the bubbles popping in his mouth frighten him; she dilutes his with water herself.
- Targets (all-profile nodes, no variants): g-te-yaru nakajima_teyaru (蓮のは、私が、お水で薄めてやります。……ママがやってあげるから — the note's own contrast: やる about her child to others, あげる to the child), sato_teyaru (美和にも一本、持っていってやろうかしら — a mother of her grown daughter; the note says 「ほかの家の子ども」 do not take てやる, so 佐藤さん never uses it for 蓮くん); g-gari nakajima_kowagari (怖がり), sato_gari (美和は子どもの頃から暑がり — new canon), sato_ask (暑がり？ それとも、寒がり？); g-dake-de sato_dake (水で薄めるだけで), glass (一口飲むだけで…軽くなった気がした).
- 中島さん stays only for the taste (she has the bath to get ready) and leaves with 蓮くん; sato +1 on c_end. 佐藤さん may take 美和 a bottle as a reward for her cooking practice (canon 177). The player's jar beside her fridge: two or three more days.
- Pins: 計量カップ 2828385, 味見 1722300, 溶ける 1546070/2, 薄める 1475500/1, 割合 1606810/1, 割る 1208000/4, かびる 1635990, 怖がり 1855550 (reading override with base, else the card shows 怖がる), 暑がり 1343470, 寒がり 1210370; gloss 梅シロップ. しゅわしゅわ is written シュワシュワ (kuromoji split the hiragana) and not taught; おたま not taught (split).
- validate warnings kept: お隣, 本当は, 二、三日, 五十／二百ミリリットル, 200, ml, cc, 梅シロップ.
- Sources: authored (Tatoeba searched for 炭酸／暑がり／怖がり／薄め: 518609 暑がりの私は… is first person and does not fit unchanged).

## Claude review (2026-12-27)

Read in full; the early taste with the ratio 1:4 (50 ml + 200 ml) recorded; 佐藤さん's jar on the windowsill, the player's beside her fridge (canon 188); てやる only for one's own child (中島さん→蓮, 佐藤さん→美和), per the g-te-yaru note; 暑がり／寒がり／怖がり (g-gari); 梅と氷砂糖だけ／薄めるだけで (g-dake-de). No changes. Set `review: ai-checked`.
