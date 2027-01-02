# Review: day202-gift-shopping

prompt: content/REVIEWING.md · input: review/day202-gift-shopping.md

No Gemini in Build 29: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station away `station-shops` 昼, Sat 19 June (ruling 7; C T). 25 nodes, 28 teach words (base 26, f-m 26). Companion: 藤井さん on comp_hello, comp_dad, comp_name, comp_color, comp_decide, price_ask, comp_thanks; the narration nodes open, open_ask and c_close name her. f-m: ハルト replaces her on all of them (`variants: when: { player: female, partner: male }`), and shop_send has an f-m variant (taken home with a 父の日 sticker instead of 宅配便 to 仙台). Romance only in f-m: c_close option 1 (梅酒, canon 76, partner +1). The player's options have no first person or gendered endings: no male variants.
- Bring-back targets, all on 店の人 or narration nodes with no variant: **g-teki** shop_teki (実用的なもの; 個人的には…おすすめしています); **g-mo-ba-mo** think_price (値段も高くなければ、重さもスマホとあまり変わらない), shop_name (色も選べれば、お名前も入れられるんですよ); **g-kiri** shop_kiri (紺は、もうこれ一つきりなんです。最後の一つですね). Day 92 used 的 for a written review (積極的に), day 125 も〜ば〜も for a flat, day 102 きり for 二人きり／辞めたきり; a shop's sales talk and a last-in-stock item are new situations. g-kiri and g-teki come back in day202-suzuki-pass (倒れたきり; 本格的に), g-mo-ba-mo in day202-sato. Review: g-muke (shop_shelf: 父の日向け; day 197's target).
- Typed price_ask: the tag's 三千三百円 (税込). Accept grid prefix {'', 税込みで, 税込み} × core {〜円, です, でした, だった, だって, って書いてあります／ある／ありました／あった, と書いてあります}. Probe (real dictionary, f-m and f-f): 43 answers, 0 misses (digits 3300円 / ３３００円 / 3,300円, kana, past forms accepted; 三千円, 三千八百円, 三千三十円, 三万三千円, 三千三百 without 円, 百八十グラム, はい rejected).
- Slip: open_ask option 3 (take one out of its sleeve and open it) → open_slip (the 店の人: 一言お声をかけてくださいね; a 見本) → open_again (the two good options).
- Cross-agent (canon 200, 201): nothing was arranged with 藤井さん before today, so open says she LINEd that morning; f-m meets ハルト at いつもの改札 at 昼 (canon 201). Her father's 醤油ラーメン (canon 200) is not repeated.
- Facts chosen (new canon): the 雑貨屋 (canon 175) and its 店の人; the umbrella (百八十グラム, 紺・グレー・茶, 三千三百円, names in a week); 藤井さん's father likes navy (the only fact about him; agent D's day200-ramen may add another); the shop's four o'clock 宅配便 pick-up, arriving 仙台 Sunday morning; ハルト's 親父 wears plain colours (canon 76's quiet man).
- Pins: 棚 1416700, 差す 1291330/1 (日が差す), 承る 1349440/2 (receive an order), 最後 1293810/2 (last). Readings: 実用的, 個人的, 重さ, 宅配便, そういえば, お父様, 三千三百円, 百八十グラム and the place names.
- validate warnings kept: ハルト (name); 百八十グラム, 三千三百円 (merged for their readings); たためる, 選べる, 試せる (potential forms; furigana right); せる (付き合わせて, split by kuromoji); お送り (in お送りする; furigana right).
- Sources: authored. Tatoeba searched (個人的には 118119 / 9817697, 折りたたみ傘 939484 / 11029730, 一つきり 3684316): none fits the scene verbatim.

## Claude review (2026-12-27)

Read in full in both companions (base 藤井さん, f-m ハルト; every companion node has its variant; targets on the 店の人's lines and narration). 実用的な／個人的には (g-teki), 値段も高くなければ、重さも／色も選べれば、お名前も (g-mo-ba-mo), 一つきり (g-kiri) natural. The navy umbrella agrees with day 200 (藤井さん's father). No changes. Set `review: ai-checked`.
