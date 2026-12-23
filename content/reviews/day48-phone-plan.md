# Review: day48-phone-plan

## Author notes

Written by the implementer (Claude, Opus, agent F), 2026-12-23. No Gemini in Build 7; the controller adds the language review.

- Sources: all quest lines authored. Grammar-note examples: g-to-wa-kagiranai tatoeba:138006, 147617, 179683, 204891; g-totemo-nai tatoeba:159275, 162322, 164679, 143151.
- Scene: Sat 16 Jan, 昼, 駅前の携帯ショップ (station away slot), snow since the night before (week 7 news). She booked the visit; she pays 七千百五十円 a month for a 30 GB plan but uses about 3–4 GB (Wi-Fi at home and work). Staff (`phone-staff`, 接客敬語): ご用件 → say_why (typed) → 本人確認 with her マイナンバーカード, usage sheet (document) → thought (三十ギガなんて、とても使い切れない) → staff: 大きいプランがお得とは限りません → comparison table (document: たっぷり 30 GB 七千百五十円 / スタンダード 10 GB 四千四百円 / ライト 5 GB 二千九百七十円; calls 二十二円 per 30 s; slower over the data cap) → pick (typed; ライト accept, スタンダード branch; flag `phone_plan`) → video option (動画見放題, a month free, then 五百五十円) as a choice: はい、結構です is the slip (sounds like yes; the staff starts adding it) → declined (結構です as a polite decline) → 補償サービス 八百八十円 (typed: decline → insure_no with 画面が割れるとは限りません; お願いします → insure_yes) → summary document per plan (from 二月一日) → staff_bye (snow, 足元) → close (高いプランがいいとは限らない).
- Choices: two typed nodes have two legitimate directions and branch (R15). いいです and はい、結構です on the protection question are ambiguous and in neither list (tested as rejected). Keeping the 30 GB plan is not listed (the scene shows she came to cut the bill).
- Pins: 携帯 1250680 s2, 承る 1349440 s2, 見直す 1259900 s2, 得 1454490 s1, 結構 1254760 s3 ("no, thank you"), 超える 1593070 s2, 割れる 1208020 s2. Readings: the prices, 二月一日 (ついたち), 使用量 (merged), 使い切れ → 使い切る, お待ち／おかけ／お調べ／お付け with base verbs.
- Probe (real JMdict, /tmp/sidequest-day48-phone-plan, f-m): 105/105 as intended after one round (added 安いプランに変えたいです, 料金プランの相談です, particle-less プラン変えたい…, いや、 before the declines). Rejected on purpose: はい, こんにちは, スマホを買いたいです, 解約したいです, プランです (say_why); はい, たっぷりプランにします, 今のままでいいです, お願いします, どちらでもいいです (pick); はい, いいです, はい、結構です, 考えます (insure).
- validate warnings kept: number + ギガ tokens and merged prices (not taught), Wi-Fi, せる (お待たせ), お気 (お気をつけて).
- Length: 25 nodes; 21 teach words, all 21 on every path.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
