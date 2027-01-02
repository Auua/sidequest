# Review: day28-sato-away

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 4; the controller adds the language review.

- Sources: offer_yes is tatoeba:1142864 (困った時はお互い様ですよ, as in day2-parcel); the rest is authored. The g-dono-kurai note's examples are tatoeba:200409 and tatoeba:224770.
- Facts: Sun 27 Dec, morning. She is back on 一月三日 (Sun 3 Jan, the outline's day35-back); the 実家 is a little over three hours by shinkansen (new canon; see the packing quest for the train times). return_day is not read: the scene names only the day she comes back, the same on every path. Yesterday's お餅 (day27-sato-mochi) is thanked in one of the two tell options. warn calls back day5-sato-burglary (空き巣, window locks).
- Choices: three hours (not four) because 四時間 is read よんじかん by kuromoji and a merged 四時間 pin loses typed digits; 三時間 reads さんじかん and matches 3時間.
- Pins: 空き巣 s3, 狙う s2, 渡す s3, 戻る s2, かかる 1207590, 鍵 s2 (lock), ゆっくり s3 (comfortably), よろしく 2835139. Readings merged: 一月三日 いちがつみっか, 三日 みっか, 良いお年を, お互い様, 電話番号, 年末年始; 狙わ → 狙う.
- Branches: how_long has no branch: every realistic length (the day she is back, three days to a week, 年明けまで) goes on, since the length depends on return_day, which the scene does not show. sato_keeps_parcels → known (choice of two thank-yous) else offer (yes sets the flag; no → offer_no).
- Probe (real JMdict, /tmp/sidequest-day28-sato-away, f-m and m-m): 96/96 as intended after one fix round (added 電話ください／連絡ください without を; switched 四時間 → 三時間 for digits). Rejected on purpose: はい, 長いです, 二週間, 一か月, 三時間 (how_long); 遠いです, other hour counts (travel_q); はい, 大丈夫です, 電話します (moshi).
- validate warnings kept: 一月三日 (merged reading, not a headword), 過ごせる (hint) and 狙われる (note): potentials/passives JMdict lists only under the base verbs.
- Length: 21 nodes; 25 teach words (22–23 on one path).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid and hint; flags (sato_keeps_parcels both ways) and the 良いお年を／あけまして slip are right; 佐藤さん's register (polite with ね／よ, あら) matches earlier days.

**Decisions:**
- moshi: the line began 「はい、わかりました。」, which is the player's word, not 佐藤さん's; now 「それから、もし留守の間に…」 (hint en adjusted). Applied.
- how_long: dropped 三日間 and 三、四日 (too short for any return_day: she is away 4–7 days). Applied.
- Teach count above ~20 across all paths (about 18–23 on one path): accepted.
