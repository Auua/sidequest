# Review: day28-mama-line

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 4; the controller adds the language review.

- Sources: ask_when／ask_when_28 are tatoeba:228658 (いつ頃着きますか。, fits 父's stiff LINE です／ます); g-itsu examples tatoeba:228658 and 10817021. The rest is authored.
- Facts: Sun 27 Dec, 夜, the family group LINE (all profiles, like day16-family-tickets). return_day (ruling 5; unset → 29): 母's opener names the day (28: 明日、仕事納めのあと; 29: 明後日; 30／31: 三十日／三十一日まで、あと三日／四日), and 父's question goes to the input for that train (day28-packing: 二時十分, or 十時四十分 on 28). dad_pickup (day16): true → 父 and 母 at the 改札 at that time; false or unset → 母: 駅に着いたら連絡してね. mama_snow follows the day-27 news and day28-packing (snow possible in her 実家's town). New canon: her cousin's family comes on 元日 at lunchtime (outline day 33); 母 cooks 肉じゃが or 鍋 the evening she arrives (flag homecoming_dinner).
- Grammar: g-itsu (new, vault "いつ (milloin)") on ask_when, ask_when_28 and cousins_q (her own いつ来るの？). Review: g-te-oku (cousins_when, food_nikujaga), g-kitto-tabun (mama_snow).
- Typed answers: ask_when accepts the arrival time in any natural form (二時十分 / 二時過ぎ / 二時ごろ / お昼過ぎ / 14時10分, with 午後・駅には・十一時の新幹線で、 …); ask_when_28 likewise (十時四十分 / 十時半過ぎ / 十一時前 / 22時40分). Digit forms are listed because the merged readings of 二時十分／十時四十分 do not take typed digits. cousins_q accepts いつ questions in casual and polite forms, bare いつ？, and 何日／何時に来るの (母's reply names the day and the time). いつに来るの, 誰が来るの and a bare そうなんだ are rejected.
- Pins: いとこ authored gloss, 改札 s2, いよいよ s2, 了解 s2, 鍋 s2 (hot pot), 楽しみ s2; 気をつけ merged with base 気をつける.
- Probe (real JMdict, /tmp/sidequest-day28-mama-line, f-m and m-m): 89/89 as intended after one fix round (digit times added).
- validate warnings kept: "LINE" in hints (reading pinned らいん), 二時十分／十時四十分 (merged readings), いとこ (authored gloss).
- Length: 26 nodes; 24 teach words across all paths (about 18 on one path).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid and hint. 母's casual LINE voice and 父's stiff polite one match day 3／day 16; いつ is drilled twice (father's question, the cousins); return_day and dad_pickup paths and the homecoming_dinner flag are right. No changes.

**Decisions:** none needed.
