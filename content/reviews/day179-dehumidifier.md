# Review: day179-dehumidifier

prompt: content/REVIEWING.md · input: review/day179-dehumidifier.md

No Gemini in Build 26: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; 夕方 after work, slot station with `away: denki-store` (駅前の家電量販店, as in places.yaml; ruling 5; C T). 25 nodes, 23 teach words, no variants. News 179 (除湿機 sales up) matches the shelf sign 「梅雨の前に！　除湿機、売れています」.
- Choices made for ruling 5 (no brand names; types only): コンプレッサー式 (tank 三リットル, 十二キロ, ¥27,800; best from the rainy season into summer, the room doesn't warm up), デシカント式 (tank 二リットル, light (六キロ in the header only), ¥16,800; good in winter, warms the room, higher 電気代), ハイブリッド式 (tank 四リットル, ¥39,800). All three have a 衣類乾燥 mode. The 店員 asks how many rooms (ワンルーム: no carrying about), so the heavy compressor type is fine. **Bought: the コンプレッサー式, white (white／grey／light blue), ¥27,800, free delivery Fri 28 May 二十時〜二十一時; the store phones before delivering.** Sets `dehumidifier: true` on every path. For agent E (day180-delivery): 八時〜九時 as agreed; the box is big (12 kg); a phone call before.
- Slip: c_call option 3 (calling 「すみませーん！ 除湿機って、どれがいいですか？」 across while the 店員 explains a washing machine to an older couple) → 店員 asks her to wait → c_call_again (apologise and wait | let them go first).
- Targets: g-ikutsu on think (衣類乾燥ができるのは、いくつあるんだろう: her own question, answered 三つとも), staff_rooms (お部屋は、いくつございますか), staff_tank (タンクの大きさも、いくつかございまして: the note's いくつか). New situation vs day69 (chocolate bars). Review: g-hou-ga on staff_type (コンプレッサー式のほうがおすすめです), g-douyatte-dono on staff_how (どうやって捨てるか、お見せしますね) and staff_color (どの色になさいますか; three colours).
- Pins: 除湿機 1711250, 式 1319060/1, ずらりと 2008600, 衣類乾燥 (gloss), 電気代 1443100, 洗濯物 1391020, 捨てる 1322320/1, 指定 1309910, 年配 1469090/2. validate warnings kept (header comment).
- Sources: all authored.
- Probe (real JMdict, f-m and m-m): time_q 46 inputs: 二十時から二十一時／20時から21時／２０時から２１時／20時〜21時, 夜の八時から九時, 8時から9時, 一番遅い時間, 最後の時間, 二十時から, with でお願いします／で／にします／がいいです／の間で, 明日の／金曜日の, fillers: accepted. 十八時から二十時, 18時から20時, 午前中, 七時半, 六時から八時, 十四時から十六時, 夜, 明日, 八時: rejected. Two misses noted: 20:00〜21:00 (colon times: agent A's engine fix, not in this branch) and the digit form 20時から21時の間で (the kanji form and 20時から21時 match; looks like the time-before-の reading issue agent A is fixing). 92 checks.

## Claude review (2026-12-27)

Read in full. staff_rooms 「お部屋から部屋へ」 → 「お部屋からお部屋へ」; time_q 「早くても七時半ごろにしか帰れない」 → 「帰りが早くても七時半ごろになる」. Delivery 二十時〜二十一時 agrees with E's day180-delivery. 23 teach words, accepted (a shopping scene). Set `review: ai-checked`.
