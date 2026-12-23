# Review: day28-packing

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 4; the controller adds the language review.

- Sources: tv_other is tatoeba:1602152 (所によって、雪が降るかもしれません); the g-kitto-tabun examples are tatoeba:80474, 203344 and 8724570. The rest is authored.
- Facts: Sun 27 Dec, 昼. TV forecast follows the day-27 news (heavy snow in 北日本 until about the 29th) and the day-28 news (the homecoming rush). New canon: her 実家 is not in 北日本 (her shinkansen does not go north); the trip is a little over three hours (day28-sato-away); outbound train per return_day (ruling 5): 28 → 七時半発 after 仕事納め, arriving 夜の十時四十分; 29 (and unset), 30, 31 → 十一時発 on that date, arriving 二時十分; reserved seat in car 7 (七号車). The weather app for her 実家's town: tomorrow cloudy, low −1°C; the day after cloudy then snow, 40%, low −3°C. She packs two jumpers, thick socks, a scarf, changes of clothes and wears the black down coat (day 14). Non-f-m: 母's gloves (day 20) go on top; f-m: the phone charger (the f-m gloves went to ハルト). New canon: her cousin's children come at New Year (outline day 33); she prepared お年玉 in ポチ袋 bought at the 百円ショップ, clean notes folded in three.
- Grammar: g-kitto-tabun (new, vault "きっと・たぶん・もしかしたら (varmuusasteet)") on train_q, train_maybe, train_ok, snow_q, snow_no, cold. Review: g-deshou (tv_north), g-kamoshiremasen (tv_other, train_maybe, snow_q), g-te-oku (gift, otoshidama).
- Branches (R15): train_q — probably fine (main) vs may be late, incl. たぶん／きっと遅れる (→ train_maybe, then rejoin). snow_q — might snow, incl. たぶん／きっと降る (main) vs たぶん降らない (→ snow_no, rejoin). Bare 降る／降らない／雪 skip the drilled form and are rejected, like a bare うん.
- Readings pinned: 所 ところ (kuromoji: しょ), 天気予報, 仕事納め, 指定席, 念のため, 充電器, 北日本, 大雪 おおゆき, 帰省ラッシュ, 降水確率, 最低気温, 四十パーセント, ポチ袋, お年玉, 百円ショップ, 三つ折り, 運行情報, 一番上, the dates and times (しちじはん, じゅうじよんじゅっぷん, にじじゅっぷん, じゅうにがつにじゅうくにち …), 七号車 ななごうしゃ, 一度／三度. Pins: 大雪 s1, お札 1001920, 厚い s1, いとこ authored gloss "cousin" (JMdict splits it by age and sex).
- Probe (real JMdict, /tmp/sidequest-day28-packing, f-m and m-f): 76/76 as intended on the first run.
- validate warnings kept: the merged times, dates, 七号車 and 四十パーセント (not JMdict headwords), いとこ (authored gloss).
- Length: 25 nodes; 26 teach words across all paths (21–22 on one path).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, accept grid and hint. The forecast matches day 27's news (あさって = 29日); きっと／たぶん／もしかしたら are drilled in sensible contexts (train delay, 40% snow, colder at home); per-return_day ticket lines are consistent with canon. No changes.

**Decisions:** none needed. Note for Build 5: arrival 二時十分 (or 22:40 on 28) at the 実家's station; day30-arrival (夕方 in the outline) should include the trip home from the station.
