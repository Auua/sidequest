# Review: day205-train-delay

prompt: content/REVIEWING.md · input: review/day205-train-delay.md

No Gemini in Build 30: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; the town station 朝 八時〜, then the office at 九時十分, Tue 22 June (news 205: 大雨、電車に遅れ) (ruling 3; C T). A town slot (location station, no away place, as day 40/169). 21 nodes, 19 teach words; no variants.
- Heavy rain: she walked instead of cycling (canon 143). The 北口 board: 大雨の影響で、上下線とも、二十分ほどの遅れ. Her usual 八時十二分 gets her to the office at 八時五十分, so today about 九時十分 (始業 九時, 朝会 十時, canon). A stranger (隣の人, no gender) asks the 駅員 about the next train (八時三十二分ごろの見込み) and the 遅延証明書 (at the gate of the station where you get off, or printed from the website). New vs day 40 (snow, suspended, phone call, bus): a delay, a message, the certificate at the arrival gate.
- The message to 部長 before 始業: two polite versions (not tracked); a chatty one is the slip, caught before sending (her own narration) → c_msg_again. 部長 replies (plain, warm: 了解。この雨じゃ、仕方ないね。足元に気をつけて), asks when she'll get in (typed), and says with a 遅延証明書 it won't count as late. The train came at 八時三十三分, packed; the certificate at the office station's gate (document); the office at 九時十分.
- Typed time_q: target 九時十分 (八時五十分 + 二十分) or 十分 late. A reply giving the train's 二十分 is natural too and branches to b_twenty (部長 works out 九時十分); a cautious 九時半 branches to b_safe. Rejected: 八時五十分, 八時三十二分 (the train, not the office), 十時, 九時, 三十分.
- Targets (all-profile nodes, no variants):
  - g-te-sumu: stranger (二十分で済めばいいんですけど), b_ok (遅刻にならずに済むから), close (遅れは、結局、二十分で済んだ).
  - g-ni-shite-mo: n_calc (間に合うにしても、間に合わないにしても、部長には一言), stranger (それにしても、すごい雨ですね).
  - g-no-deshou-ka: stranger_ask (次の電車は、何分ごろになるのでしょうか), stranger_ask2 (遅延証明書は、こちらでいただけるのでしょうか). The plan's version is the player's question to the 駅員; a player line can only be an option (no teach), so a passenger beside her asks, and she needs the same answer.
- Pins (checked against JMdict): 遅延証明書 2135020, 見込み 1604480/2, 済む 1295070/2 ("result less severe than expected"), 改札 1200840/2, 仕方ない 1305440/2 (merged reading); readings 降り おり (base 降りる; お降りになる was read おふり), times merged (八時十二分 はちじじゅうにふん …).
- Probe (real dictionary, 46 answers): 九時十分(ごろ／ぐらい／くらい)(です／になりそうです／に着きます…), 9時10分, kana, 九時過ぎ／すぎ, 九時を少し過ぎそうです, 十分(ぐらい／ほど)遅れ(ます／そうです), 10分, 十分ほど遅刻しそうです all accept; 二十分… → b_twenty, 九時半… → b_safe; 八時五十分, 八時三十二分, 十時, 九時, 八時半, 三十分遅れます, 遅れます, はい rejected. One miss: the mixed 「九時10分ごろです」.
- Sources: authored (Tatoeba's 列車は３０分遅れている。 and the like are too bare for the scene).
- validate warnings kept: 二十分, 九時半, 六月二十二日 (merged readings), おかけ, せる; the day file's "station slot without away place".

## Claude review (2026-12-27)

Read in full; 駅員 keigo, the passenger's のでしょうか, 部長's plain reply; times agree (八時十二分 + 二十分 → 九時十分; 朝会 十時 as canon). 間に合うにしても (g-ni-shite-mo), 二十分で済めば／遅刻にならずに済む (g-te-sumu) natural. No changes. Set `review: ai-checked`.
