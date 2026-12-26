# Review: day175-mama-call

prompt: content/REVIEWING.md · input: review/day175-mama-call.md

No Gemini in Build 25: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夜 九時半 (ruling 8; C). 20 nodes, 20 teach words; one variant (chichi, f-m: ハルトさんと一緒に), which teaches the same target.
- Matches news 175 as sent: cloudy all day, rain from late at night (close: it starts after the call). 梅雨 is close (news 169).
- Choice made for ruling 8: おばあちゃん's yearly health check: mostly fine, only 血圧 a little high; the doctor: less salt (塩分を控えめに), walk a little every day; 梅干し one a day at most (she laughs: one is like medicine — her own 梅干し, days 155/165). On rainy days she can't be bothered to go out.
- Slip: c_obaa option 3 (ちゃんと歩かなきゃ。梅干しも、もう食べちゃだめ！) → slip (おばあちゃん: even you scold me) → c_obaa_again (the two gentle suggestions, with ごめんね。心配なの).
- 母 takes the player's suggestion up and repeats it to おばあちゃん in her own words (mama_walk: 私と一緒に、田んぼの周りを散歩したらどう？ | mama_taiso: 朝のテレビ体操、…やってみたらどう？), so the player's たらどう？ is taught on an NPC line (R22). 母 calls her mother-in-law おばあちゃん (the family's word) and uses 私 to her, お母さん to the player.
- 父 (polite): the 田植え is done (お隣 started in May, day 161), frogs at night; come home once the rainy season ends (f-m: with ハルトさん; canon day 155 promised the summer); the player: summer holidays | お盆 (not tracked); 陽太くん's tests from Thursday (27 May, day 168), 健太さん quizzes his English words nightly.
- Targets: g-tara-dou on mama_dehum (除湿機、買ったらどう？), mama_walk | mama_taiso (every path passes one), chichi (帰ってきたらどうですか, base and f-m variant). New situations vs day44. Review g-gachi on mama_doc (家にこもりがち).
- Pins: 除湿機 1711250, 控えめ 1279070, おっくう 1182650, 体操 1409580/1, 周り 1604290/2, ぽつぽつ 1012010/4, 壊す 1199890/2. validate warnings kept: 九時半, 一日一個, names, せる, 帰れる.
- Sources: all authored. No typed input, so no probe.

## Claude review (2026-12-25)

Read in full in every profile; checked against canon (the clean-up on day 164, 佐藤さん's お互い様, 美和さん's first lesson, 陽太くん's tests from Thu 27 May, the 資源ゴミ on the first Wednesday) and news 174–175. One change: the retry option 「ごめんね。心配なの。」 → 「ごめんね。心配だったから。」 so it suits a male player too. Set `review: ai-checked`.
