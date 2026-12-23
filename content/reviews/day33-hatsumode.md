# Review: day33-hatsumode

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 5; the controller adds the language review.

- Sources: all lines authored; the g-to-yomimasu examples are tatoeba:1578179, 10984931 and 8605157.
- Scene: Fri 1 Jan 2027 (元日), after lunch, 近所の神社 (no-walk slot, away: shrine), with 父, 母, おばあちゃん, 健太さん and the children (day33-osechi). A queue at the 鳥居; おばあちゃん: walk at the side of the 参道 (the middle is the gods' path); 手水舎 (slip: drinking from the 柄杓; correct order: left hand, right hand, rinse the mouth from the left hand, stand the ladle up to rinse the handle). 父: a 五円玉 for the お賽銭 (ご縁), 二礼二拍手一礼. Wish (choice; f-m adds one about ハルト). 陽太くん pays for his おみくじ with his own お年玉 and gets 大吉 (第三番); the player reads it for him and explains how 大 is written (大きいの大); he knows 大 from school. Her own: 第十二番 吉 (願望 思うようになる, 待ち人 来る 遅くなる, 旅行 行ってよし); 父 reads 待ち人 for her and calls her by bare name; 母 teases (いい人が来るってことかもね; no partner named, all profiles). She keeps it in her wallet or ties it (flag `omikuji_kept`). さくらちゃん falls asleep on 健太さん's back on the way home.
- Grammar: new g-to-yomimasu (vault "～と読みます・～と書きます (lukutapa ja kirjoitustapa)") on kichi_q, kichi_plain, kaku_q, kaku_plain, machibito. Review: g-to-kaite-aru (saisen 〜という意味です, machibito 〜と書いてありますね, contrasted in the note), g-chan-kun, g-mo (kaku_done, tie_done).
- Branches (R15): kichi_q — 大吉と読みます／だいきちって読むんだよ (main) vs a bare 大吉／大吉だよ (→ kichi_plain: 父 models 「だいきち」と読みます; rejoin). kaku_q — 大きいの大と書きます／大人の大って書くんだよ (main) vs a bare 大きいの大（だよ） (→ kaku_plain: 父 models the sentence; rejoin). Rejected: wrong readings (きち, だいよし), 大と書きます (no explanation), こう書くよ (no gesture in a dialogue scene).
- Readings pinned: 手水舎 ちょうずや, 柄 え, 手 て (二回手を: kuromoji しゅ), 上 うえ (いちばん上: kuromoji じょう), 行っ いっ base 行く (行ってよし), 二礼二拍手一礼 (merged), お賽銭, 五円玉, ご縁, おみくじ (merged), 第三番／第十二番, 大吉, 吉, 大 だい, 待ち人, 陽太くん etc. Pins: 引く 1169250 s4 (draw), すすぐ 2827411 (rinse the mouth), ご縁 2803760 s2, 吉 2230960 s1, 待ち人 s1, 端 s1, お賽銭 1573140, おみくじ 1270440.
- Probe (real JMdict, /tmp/sidequest-day33-hatsumode, f-m and m-m): 83/83 as intended on the first run.
- validate warnings kept: 陽太／陽太くん (name), ハルト (f-m option).
- Length: 25 nodes; 24 teach words on the keep path (22 on the tie path).

## Claude review (2026-12-23)

Read in full; no changes. 手水 order, 二礼二拍手一礼, 五円玉 (ご縁) and the おみくじ wording are right. Set `review: ai-checked`.
