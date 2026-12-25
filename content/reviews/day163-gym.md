# Review: day163-gym

prompt: content/REVIEWING.md · input: review/day163-gym.md

No Gemini in Build 24: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: gym` 夕方 (ruling 3; C T). After work at 駅前のジム. Reads `gym_member` (day37-gym; first read since day 45): true → m_hi／m_card (greeted by name, membership card, four months since January) | false or unset → t_hi／t_card (a paid 一日体験 ¥1,100; she only looked round in January). The paths meet at crowd; a second branch (end_check) gives members m_bye and trial players t_join (join → `gym_member` true | think it over → false). 27 nodes, 19 teach words. No variants (no first person).
- Targets (day-163 repeats, on shared nodes every path and profile sees, no variants): g-zurai (s_player: 腕が上がりづらくて。肩も、回しづらいんです — physical stiffness, close to the note's core use but a new situation vs day45), g-toka-toka (s_tip: テレビを見ながらとか、お風呂のあととか、少しずつやるといい), g-tsumori-de (s_reply: 毎日続けるつもりで、寝る前に五分だけ、やってみます).
- Etiquette: stretch option 3 (leaving the towel on the bike to keep it) → stretch_slip (the staff asks her not to; someone is waiting) → stretch_again (two options that free the bike). New vs day 37 (wiping the machine).
- Typed: bike_q (minutes on the bike under the sign 「混雑時は、お一人様三十分まで」 shown in crowd: 十五分〜三十分, 10分, × です／ぐらい／くらい／にします／でお願いします／乗ります／だけ／で／かな, 三十分まで). Branch: 四十分, 四十五分, 五十分, 一時間, 二時間 → bike_rule → back to bike_q. 十分 left out (じゅっぷん／じゅうぶん ambiguous); 10分 listed. Probe with the real JMdict: 42 answers (28 ≤ 三十分, 9 longer → rule, 5 wrong: はい, いいえ, 三時間, 五分, わかりません); two misses fixed (〜で, 〜かな), then 0 unexpected.
- New canon chosen: busy weekday evening and the 三十分 sign, 一日体験 ¥1,100, legs lighter thanks to the bike commute, the shoulder stretch (thirty seconds, slowly; at home while watching TV or after the bath), five minutes before bed every day; trial joiners get their card next week.
- Pins: 込む 1593410/1, こぐ 漕ぐ 1400530/2 (pedal), 伸ばす 1600290/2 (stretch), 足 1404630/2 (leg). Readings: こい → base こぐ (verb), お待ち → 待つ, 一日 いちにち, 回し → 回す.
- validate warnings kept: 六時半, 四か月, 千百円, the minute counts, 三十秒, 10 (merged numbers; not taught).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile; checked against canon (days 37, 149, 158, 160, 161: the agenda, the gym visit in January) and news 162–163; `gym_member` has a fallback; no changes. Set `review: ai-checked`.
