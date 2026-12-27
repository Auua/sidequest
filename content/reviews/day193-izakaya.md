# Review: day193-izakaya

prompt: content/REVIEWING.md · input: review/day193-izakaya.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: izakaya` 夜 (ruling 5; C T). 28 nodes, 22 teach words; no variants (the player speaks polite only; the typed answer takes 私／僕).
- Choices for ruling 5: 高橋さん's 気合い入れ for 鈴木さん, Thu 10 June 七時–九時, nine days before the exam. 鈴木さん: ウーロン茶 — no alcohol since 3 June (the plan's first day) until the exam. Menu: canon 61's drink prices; food prices new (枝豆 ¥300, 唐揚げ ¥500, 焼き鳥の盛り合わせ ¥700, だし巻き卵 ¥450, ポテトサラダ ¥400). 高橋さん: highball, 枝豆 and 唐揚げ; the player picks one dish (not tracked). 鈴木さん is on chapter eight today; security finished yesterday (matches canon 186: one chapter a day from 3 June, security first). 高橋さん's new story (not canon 186's): his second exam in 大阪, he went to the previous year's building; the venue had moved; he arrived five minutes before the start; advice: 下見. 鈴木さん's venue: the test centre near さくら台駅 (never been); he'll go Sun 13 June. He looks forward to one 生ビール at まるや on the way home from the exam. 高橋さん and the player split the bill; 鈴木さん's share on them. No weather claim (news 193 is the clock; only a cool night air).
- Slip: c_cheer option 3 (もし落ちても、また受ければいいじゃないですか) → 高橋さん: 落ちる is 禁句 before an exam → c_cheer_again (two apologies).
- Targets: g-gochuumon-wa on seat (ご注文がお決まりになりましたら、お声がけください), staff_order (はい、ご注文は？), staff_confirm (ご注文は、以上でよろしいでしょうか); g-renyoukei-meishi on suzuki_oolong (お酒はお休み), t_story (始まりの五分前), staff_refill (お代わり), suzuki_home (試験の帰りに). New vs day61 (the short ご注文は？ when called over; the seat line) and day64.
- Pins: 気合い 1591030/1, お代わり 1612800/1 (merged, おかわり), 会計 1198430/2 (bill), 分 1502860/1 (share; reading ぶん, nouns), 生 1378450/7, 以上 1155120/5, さくら台駅／テストセンター (glosses). Readings: 三日 みっか, 一個 いっこ, 一回 いっかい, 何分 なんぷん, 一杯 いっぱい, 二人 ふたり, 行っ いっ (base 行く), 八章目, 十二章, 三名様.
- validate warnings kept: 三名様, 八章目, 二回目, 五分前 (merged), テストセンター (glossed), せる (させて).
- Sources: all authored.
- Probe (real JMdict, f-m): drink_q 49 inputs: every menu drink (生／生ビール／ビール／ハイボール／レモンサワー／サワー／ウーロン茶／うーろん茶／オレンジジュース／ジュース) with で／でお願いします／をお願いします／をください／にします／を一つ(お願いします)／一つ／がいいです／をお願いできますか, とりあえず生(ビール), 私も／僕も／私は／僕は, 同じもので, 鈴木さんと／高橋さんと同じもので(をお願いします), fillers and final ね: all accepted; 日本酒, コーヒー, ワイン, 水, コーラ (not on this menu), 唐揚げ, 枝豆 (food), はい, お願いします, 何でもいいです rejected. 0 unexpected after adding the 私は／僕は grid.

## Claude review (2026-12-27)

Read in full; ご注文は？ (g-gochuumon-wa) and 下見／お代わり (g-renyoukei-meishi) natural; the 「落ちる」 slip is a good 禁句 point; 鈴木さん polite. No changes. Set `review: ai-checked`.
