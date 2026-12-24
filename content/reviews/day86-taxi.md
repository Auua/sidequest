# Review: day86-taxi

prompt: content/REVIEWING.md · input: review/day86-taxi.md

No Gemini in Build 13: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station away `taxi` 夜 (ruling 3; T C), straight after day86-cinema. Same speaker swap as the cinema (base 中村さん, f-m variants ハルト) on no_bus, who_first, talk_mystery, talk_film, thanks, plus the f-m narration of fare and the casual options of decide and pay. 24 nodes, 22 teach words.
- Sources: all authored. The g-sou-mo-nai note's examples are verbatim Tatoeba (10746469 雨は止みそうにないよ, 150525, 1101809).
- Grammar: g-sou-mo-nai (new; vault "Vそうもない・そうにない (tuskin)") on no_bus (バスは来そうもない — the ruling's light example), waited (乗れそうにない), driver_ok (やみそうにない), close (まだまだやみそうもない). The ruling's 今夜は帰れそうもない is avoided.
- Weather: day 86 news (天皇誕生日) says nothing about rain; I made the rain come hours earlier than forecast. Concern for the controller: news day 86 may want a line on evening rain, or leave it.
- Typed: dest (グリーンハイツまでお願いします; まで／へ／に, お願いします／いたします／できますか, 行ってください／もらえますか／いただけますか／もらえませんか, 〜というアパート, 駅の近くの, 先に). Probe with the real JMdict: 40/40 as intended, incl. rejected 駅までお願いします, 家までお願いします, グリーンハイツに行きます, a bare グリーンハイツ (kept out: too curt as the scene's model answer; it's arguable).
- Etiquette: pulling the taxi's rear door open herself (Japanese taxis' automatic doors) → door_again with the two ways to wait.
- Money: meter ¥1,800; she offers ¥1,000; 中村さん accepts, ハルト refuses (f-m only).
- Pins: ふり sense 3 (pretence), 番 sense 2 (turn), ひく 1169250 sense 6 (風邪ひくなよ, f-m only); readings 二人 ふたり, 日本 にほん (etiquette note), 足元, 大雨, 千八百円.
- validate warnings kept: ハルト; おかけ／お気 (honorific prefixes); 千八百円, 十五分 (merged readings); せる (させて in an option); 本当は (hint); 乗れる (potential); senses.ひく matches no word in f-f/m-f/m-m.
- Reads `day86_film` (mystery → talk_mystery; drama or unset → talk_film). Flags set: none.

## Claude review (2026-12-24)

- `reply` option 1: 「本当ですね。予報で聞いていたのに、傘を忘れてしまって。」 to match the day-86 news.
Set `review: ai-checked`.
