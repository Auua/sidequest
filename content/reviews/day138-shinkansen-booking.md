# Review: day138-shinkansen-booking

prompt: content/REVIEWING.md · input: review/day138-shinkansen-booking.md

No Gemini in Build 20: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 夜 (ruling 6; D T). Fri 16 Apr, 六時半: she books the Golden Week 新幹線 online before the 八時 drink at まるや (the next quest), because this morning's news (day 138) said 1–3 May is almost full. 16 nodes (17 with the end), 19 teach words (f-m 20: 改札).
- No new target. Review g-baai-wa twice (the site notice 満席の場合は, a noun + の; 母's 着く時間が変わる場合は, a plain verb) and g-tame-ni (think: 実家でお昼ご飯を食べるために、朝早いけど、七時の列車にしよう).
- The times, fixed (no flag), per the controller's GW ruling (popular times full, so a less popular train): there Sat 1 May 七時発 → 十時十分着 (3 h 10, as the December train, canon day 30; 八時–十時 満席, 十一時 ○ but too late for lunch); back Mon 3 May 十九時発 → 二十二時十分着 (the daytime trains full). ¥29,800 return per person; f-m ¥59,600 for two, 十号車 Ｄ・Ｅ. 父 picks her up by car again; 母 has lunch ready.
- Etiquette: pick option 3 (booking both the 七時 and the 十一時 "just in case", cancel later) → pick_again (the other two). 自由席 is not a slip: jiyu_no (crowded aisles, three hours standing with a suitcase) leads back to the 指定席.
- f-m (variants only): two seats side by side (seatmap, seat options: who gets the window), 母 makes lunch for ハルト too (mama_ok), ハルト pays his own and sends ¥29,800; they meet at 六時半 at いつもの改札 on the 1st (after, close: 楽しみだけど、もう緊張してる). Other profiles: one seat each way, no partner. ハルト travels both ways with her (controller's GW ruling).
- Typed mama_q (何時に着くの？): the arrival in many forms (十時十分に着く／着きます／着, ごろ, の予定, 十時過ぎ／ちょっと過ぎ, with うん／取れたよ prefixes); the departure (七時の新幹線, 七時発, 朝の七時に出る) branches to mama_dep, where 母 works out the arrival. Probe with the real dictionary: 48 answers (incl. 13 wrong: うん, 取れたよ, 十時, 10時半, 十一時, 十二時, 3時, 十九時, わからない, 10時10分に出る, 十時十分に着いた, 12時40分), 0 mismatches. (In an earlier draft with 十二時四十分 the digit form 〜の予定 was not derived from the kanji accept, a tokenizer quirk; the digit 〜の予定 stays listed as typed to be safe.)
- Pins: 取る 1326980/10 (to reserve), わずか 1240750 (a little), 料金 1554280. Readings: the clock times, 改札, 一日 ついたち, 三日（月） with 月: げつ, the car numbers, 隣同士, LINE.
- Validate warnings kept: the merged clock times and car numbers (not in JMdict; readings pinned), 乗れる／座れる (potential forms), ハルト (name, f-m).
- No source sentence fits an online booking screen; all lines authored.

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
