# Review: day25-christmas

No Gemini in Build 4: the controller adds the language review and its decisions below.

## Author notes (Claude, Opus, agent D, 2026-12-23)
- Sources: all lines `authored`. Note examples: g-te-kuru-iku Tatoeba 11527664 (花を持ってきたよ), 10726329 (傘は持ってきた？), 188833 (駅まで歩いていこうか); g-te-yokatta Tatoeba 11935865 (オーストラリアに来てよかったよ), 178862 (君が無事に戻ってきてよかった), 183290 (気がついてよかった).
- Story: Thu 24 Dec, f-m only (ruling 6), slot station／away restaurant (ruling 4). Met 七時 in the 駅前の広場, table 七時半, à la carte with pasta and pizza to share (day24-plan); she drinks little (day 19: a glass of the sparkling wine or a non-alcoholic one). Her gloves per gift_item (leather → 革, wool inside; wool → 毛糸, smartphone fingertips) and gift_wrapped (ribbon or bag), with fallbacks (unset → leather; unset → the bag line). ハルト always says his hands are cold (day 20), and wears them on the walk back. His present (my call per the brief): a small ゆず-scented hand cream, for winter hands and the 大掃除 on Sat 26 Dec (which he knows from day 21); not a scarf. They walk to the station through the illuminations at about 九時半 (lit until 十一時).
- Grammar: g-te-kuru-iku (new note, vault "～てくる・～ていく (liikkeen suunta)"), direction sense only: 歩いてきた (walk_in), お持ちしました (staff_brings, the note explains it as polite 持ってきました), typed 持ってきた (gift_out), 持ってきてくれた (gift_plain), 歩いていく (haruto_wear), typed 歩いていこう (walk_ask), walk_plain, 歩いていった (leaving). No 降ってきた (tested). g-te-yokatta (new note, vault "Vてよかった (onneksi, olen iloinen etta)"): typed 来てよかった (taste), 予約してよかった (taste_plain), 来られて、本当によかった (haruto_glad), 会えてよかった (leaving). Vault ids checked by validate. Outline review: 〜てくれる (予約してくれて, 覚えててくれた, 持ってきてくれた), not linked.
- Branches (R15): taste: plain praise → taste_plain; gift_out: handing it over without 持ってくる → gift_plain; walk_ask: 歩こう／歩いて帰ろう → walk_plain; each models the target and rejoins. Naming the gloves (手袋だよ) gives the surprise away and is rejected; タクシー／電車 are rejected (the hints and the lit-up walk steer to walking): a possible controller ruling.
- Slip: open_choice option 3 (tearing the wrapping without a word) → etiquette note (hedged: many ask 開けてもいい？; givers often say 開けてみて) → open_again with two good options; partner +1 only on a first good option. ハルト himself asks 開けてもいい？ before opening hers (both unwrap lines), so the scene shows the habit first.
- Readings/pins (export checked): 二人 ふたり, 来られ こられ (base 来る), 七時半／九時半 merged, ハンドクリーム merged (JMdict "hand cream"), 会え base 会う, いっぱい s3 "full" (kana surface only), のぞく 覗く "to peek", 荒れる s3 "to become rough (of skin)".
- Probes (real JMdict, f-m, /tmp/sidequest-day25-christmas, not committed): 119/119 as intended (taste 40, gift_out 39, walk_ask 40) after one fix round (このお店にしてよかった; 持って来た with kanji 来; 持ってきてしまった; 歩いてこう; 歩いて行こう with kanji 行 counted as the target, not the plain branch).
- Length: 28 nodes; 21 teach words in all (the gift branches split some: one path teaches about 17).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid and hint; checked flags (gift_item, gift_wrapped) and canon.

**Decisions:** order_food option 2 (also order soup) did not match what the waiter brings (pasta and pizza only): now 「うん。ピザは、マルゲリータがいいな。」. Applied. The taxi／train answers at walk_ask stay rejected (the scene steers to walking; hint says so): kept. The ゆず湯 line fits day23-sento (all profiles).
