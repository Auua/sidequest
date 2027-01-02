# Review: day159-flower-order

prompt: content/REVIEWING.md · input: review/day159-flower-order.md

No Gemini in Build 23: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: depato` 夕方 (ruling 6; C T). Fri 7 May, 六時, the デパート's 一階 花屋 (canon day 90), the 花屋の店員 (`florist`). 23 nodes (with the end and one branch), 22 teach words. All lines authored (Tatoeba 83118 「母の日にお母さんにカーネーションをあげた。」 and 142289 were style checks only).
- News 159 matched: shops busy with carnation orders, flowers sent to mothers far away, Sunday-morning slots running low (the sign), pink and orange popular as well as red (offer).
- Red is fixed (think: as a child she gave 母 one red carnation every year; 母 kept it in the kitchen vase) so day 161 can say red carnations and a vase. A bouquet (cut flowers), not a pot, so 父 can put them in a vase (ruling 8). Size small ¥3,000 | large ¥4,500 sets `mama_bouquet` = small | large (it picks the total; day 161 may read it, unset → small); 送料 ¥880; totals ¥3,880 | ¥5,380.
- 159 targets repeated (all-profile nodes, no variants in the quest): g-to-mieru open (narration: 母の日の注文が多いとみえて、店員さんが、何人も忙しそうに動いている — about the shop, from what she sees); g-goto-ni shipping (送料は、地域ごとにちがいまして); g-to-iu-naiyou called (「母の日に届けてほしい」というご注文), card_reply (「いつもありがとう」というカード).
- Typed 1: when_ask → Sunday 9 May, morning (九日／日曜日／日曜／母の日 × 午前中／朝 × にお願いします, で, がいいです, にしてください, 届けてください, 届けていただけますか…; a bare 午前中 is accepted because the sign leaves only the 9th, and when_ok confirms the date). Branch (R15): an afternoon or evening on Sunday → pm_only (only mornings are left that day), rejoins. Saturday / 八日 / 明日 miss on purpose: the sign says Saturday is closed (show before you expect). Probe (38 inputs): all intended forms pass; only the closed days and はい／今日 miss.
- Typed 2: card_ask → the message (いつもありがとう and family: お母さん、／お母さんへ。 prefixes; 体に気をつけてね, 元気でね, また帰るね, 大好き, 感謝しています, 母の日おめでとう, ありがとね…; also 「いつもありがとう」でお願いします). Probe (32 inputs): all natural messages accepted; misses: わかりません, 何も書かないでください. A free message outside the list would miss — the hints steer to いつもありがとう.
- Etiquette: queue_pick option 3 (calling out at the till in a ticket shop) → queue_slip → queue_again (take a ticket). Hedged.
- Pins: 地域 1420800, 承る 1349440/2 (to receive an order), 寄る 1219680/3 (to stop by), 控え 1279050/3 (stub, copy), しまう 1305380/3 (to put away), 合わせる 1284480/2 (to combine); glosses for 残りわずか (merged), お届け先. Readings: 九日 ここのか, 八日 ようか, the prices, 番号札, 花束, 承ります うけたまわります (base 承る).
- Validate warnings kept: 残りわずか (merged, glossed), prices and counts (merged).
- No male variants: the player's lines are polite and gender-neutral.

## Claude review (2026-12-25)

Read in full in every profile; 高橋さん's Kansai and the new とみえる (conclusions about others from what is seen) are right; facts match days 149, 152 and news 158–159; no changes. Set `review: ai-checked`.
