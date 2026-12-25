# Review: day143-bike-commute

prompt: content/REVIEWING.md · input: review/day143-bike-commute.md

No Gemini in Build 21: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station 朝 (ruling 4; D C). The first bicycle commute in the morning rain (news 143): ride in a raincoat or walk (`commute_rain` = ride | walk, used inside the quest for two branches; later quests may read it, unset → not named). Riding with an umbrella is the etiquette slip (decide option 3 → umbrella_slip → decide_again, two options). 23 nodes, 25 teach words. No typed input (ruling says D C), so no answer probe.
- Targets, every path:
  - g-te-naide: news (傘を差さないで、レインコートを着て乗りましょう), train (走らないで間に合った); also ride_go (レインコートを着て…自転車に乗って) and walk_go (自転車に乗らないで…歩いて) on their own paths. New situations: manner/means on the commute, unlike day10-pair's どうやって.
  - g-kikan-ni-kaisuu: often (choice text 週に何回), calc_three (週に三回なら、月に十二回か十三回), calc_every (月に二十回ぐらい). day30-arrival's 年に二回 was about going home; here it is the parking-fee sum.
  - g-ba: ba_ride (雨が止めば、帰りは…乗って帰れる) | ba_walk (雨が止めば、明日は…来られる), plus calc_every (毎日乗れば).
- The document: the 市営 駅前駐輪場 sign (一日利用 一回 百五十円, 定期利用 一か月 千八百円, 管理室, 午前五時〜午前一時): the plan's ¥150 / ¥1,800; the hours are my choice.
- Pins: 差す 1291330/6 (umbrella), 止む 1310640, 止める 1310670/2 (park), 向かう 1604800/2, ずっと 1006380/2 (by far), 定期 1435490/3 (pass). Readings: 一回 いっかい, 一か月 いっかげつ, 川沿い, 管理人, 市営. The counters (十二回, 二十回) are left to kuromoji (merging them gave dictionary warnings).
- validate warnings kept: 七時半 (clock time), 帰れる／乗れる (potentials, not taught).
- Sources: all authored; Tatoeba had 雨が止めば sentences (80376, 204786) but none fitting the scene unchanged.
- Choices made: she owns a raincoat from last year; the 管理人 is a walk-on (literal speaker label). Leaves at 七時四十分 by bike; on the platform at 八時五分.

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
