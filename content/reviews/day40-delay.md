# Review: day40-delay

No Gemini in Build 6: the controller adds the language review and its decisions below.

## Author notes (Claude, Opus, agent E, 2026-12-23)
- Sources: all quest lines `authored`. Grammar-note examples from Tatoeba: g-sou-desu-yousou 142025 (雪が降りそうだ), 189751 (雨が降りそうです), 107639 (彼は元気そうだ); g-sei-de 85300 (病気のせいで…), 98425 (…遅れたのは雨のせいだ), 100459 (不注意のせいで…).
- Story: Fri 8 Jan, 八時, the town station (a town slot, not away; the validator's station-without-away warning is justified in the day file, as for day6-train). The board (document: 大雪の影響で上下線とも運転見合わせ; 再開は九時ごろの見込み; 振替輸送 by 市営バス from 駅前の三番乗り場) shows what the stranger's question needs; bus_plan shows 九時半 before 部長 asks. The news item's wording is not quoted (written in parallel).
- Grammar: g-sou-desu-yousou (new, vault "V・adjそうです (ulkonaon perusteella)") in all four shapes: V stem (強くなりそう, 遅れそう, 滑りそう, 来そう, なりそう, かかりそう), ない→なさそう (来なさそう), な-adj (大変そう), and 混んでいそう; typed in stranger_q and time_q. g-sei-de (new, vault "せいで・せいだ (kielteinen syy)"): stranger, the slip option (雪のせいなんだから), reason_plain, bus; typed in reason_q. The board uses 影響で, which the note names as the neutral station form. The validator checked both vault ids.
- Readings: 来なさ pinned to こなさ／base 来る (kuromoji read 来なさ as なさる), 九時半 くじはん, 三十分 さんじゅっぷん, 振替輸送 ふりかえゆそう, 遅延証明書 ちえんしょうめいしょ, 三番乗り場 さんばんのりば, 市営バス しえいばす, 上下線 じょうげせん. Sense pins: 改札 "ticket gate" (2), 見合わせる "to postpone; to withhold" (2, was "exchange glances"), 見込み "expectation; forecast" (2), しばらく "for a while" (2), 動く "to operate; to run" (2).
- Branches (R15): stranger_q plain or hearsay answers (九時ごろです, 再開するそうです, 見込みです) → stranger_plain (models 来なさそう); reason_q without せいで (雪で, 大雪の影響で, bare 電車が止まっています／遅れそうです) → reason_plain (部長: この雪のせいで止まっているのか); time_q plain → time_plain (かかりそう), a later estimate (十時ごろ, 一時間) → time_late.
- Slip: call_when option 3 (it's the snow's fault, explain on arrival) → hedged etiquette note (tell work before the start time; 遅延証明書; some teams just chat) → call_again with the two good options.
- Probes (real JMdict, f-m, /tmp/sidequest-day40-delay, not committed): 123/123 as intended after one fix round (added short plain 〜そう forms and 〜って書いてあります).
- Length: 23 nodes, 21 teach words.

## Claude review (2026-12-23)

Read in full; no changes. She commutes by train (Month 2 outline, day 40); the town map is schematic. Keigo to 部長 on the phone is right. Set `review: ai-checked`.
