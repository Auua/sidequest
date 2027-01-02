# Review: day149-bike-flat

prompt: content/REVIEWING.md · input: review/day149-bike-flat.md

No Gemini in Build 22: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station away `bike-shop` 夕方 (ruling 3; C T). A flat back tyre at the station bike parking; she pushes it through the 商店街 to the 店長 (day 135's gruff, kind speech: おう, 〜かい, 〜だぞ, 〜な, 〜なよ). 26 nodes, 22 teach words.
- Target g-te-goran (every path, no variants): t_press (ここ、タイヤを、指で押してごらん), t_tube (この水の中に、チューブを少しずつ入れてごらん), t_pump (今、自分で入れてごらん). An older shopkeeper to a younger customer, within the note's scope (adults to people younger than them). New vs day84-neighbour-kid (folding paper with a child). Review: g-yasui-nikui (t_air パンクしやすい).
- Flag read: `commute_rain` via the branch `commute` (walk → c_walk; ride or unset → c_ride), per ruling 3 (she still rode today on the walk path).
- Etiquette: react option 3 (買ったばかりなのに、もうパンクするなんて、この自転車、弱いんですね) → slip → again (two, with すみません).
- Typed: t_hi (the flat back tyre: パンクした／空気が抜けた／ぺちゃんこ, with 後ろのタイヤが, plus requests to fix it; 前のタイヤ and other faults rejected); air_q (月に一回 and variants: 一か月に一回, 月一, 毎月, 〜入れます／〜は入れる, 〜ぐらい／くらい; 毎日, 週に一回, 年に一回 rejected). Probe with the real JMdict: 82 answers (41 per node, 14 wrong), 0 mismatches after adding 〜くらい (not normalised to ぐらい), plain 入れる, 毎月です, 月一回, 入れておきます.
- New canon chosen: a small nail; パンク修理 千円, about thirty minutes; the shop's free pump; pumping at the start of each month.
- Pins: パンク 1103110/1, 穴, 刺さる, 抜ける, 運, 固い, 空気 1245470/1, ただ 1538900/2 (free of charge). Readings: 川沿い かわぞい (merged), へこん → へこむ, クリーム色 くりーむいろ (kuromoji read くりーむしょく).
- validate warnings kept: 六時半 (merged time), 乗れる (kuromoji's base of 乗れない; not taught).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full; Kansai forms (怒らはって, 間に合わへん, 使えへん) are right; no changes. Set `review: ai-checked`.
