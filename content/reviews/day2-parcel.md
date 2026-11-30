# AI cross-check: day2-parcel

prompt: content/REVIEWING.md · input: review/day2-parcel.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-11-30 (gemini-3.6-flash)

Answered by gemini-3.6-flash after: gemini-3.8-flash (Gemini server error (503). Try again later.); gemini-3.5-flash (Gemini server error (503). Try again later.); gemini-3.7-flash (Gemini server error (503). Try again later.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | check_time | The reading for 何時 in 何時までに is given as いつ, but asking 'by what time' requires the reading なんじ. | きょうじゅうにとどけてもらうにはなんじまでにもうしこみをすればいいのかな |
| 2 | ask_day (accept) | The reading for 本日中にお願いします is listed as ほんじつちゅうにおねがいします, but 本日中 is read ほんじつじゅう. | ほんじつじゅうにおねがいします |
| 3 | ask_time (accept) | The readings for １９時から２１時の間 (and its variations with お願いします / お願いいたします) mistranscribe ２１時の間 as にいちときのま instead of にじゅういちじのあいだ. | じゅうくじからにじゅういちじのあいだ / じゅうくじからにじゅういちじのあいだでおねがいします / じゅうくじからにじゅういちじのあいだでおねがいいたします |

## Decisions

- 2026-11-30 #1 (check_time, 何時 read いつ): **applied.** Added `何時: なんじ` under `readings:`; the hints' 何時 are なんじ too.
- 2026-11-30 #2 (ask_day accept, 本日中 read ほんじつちゅう): **applied.** Added `本日中: ほんじつじゅう` under `readings:`.
- 2026-11-30 #3 (ask_time accept, ２１時の間 read にいちときのま): **applied.** Added `２１: にじゅういち` and `時の間: じのあいだ` under `readings:`; the export now shows じゅうくじからにじゅういちじのあいだ. The shown lines (confirm_today / confirm_tomorrow) already used 〜までの間 with 間 pinned to あいだ.
