# Review: day194-haruto-weather

prompt: content/REVIEWING.md · input: review/day194-haruto-weather.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- `profiles: [f-m]`; home 夜 九時, Fri 11 June, the night before 月見寺 (ruling 6; P). 18 nodes, 16 teach words; no variants (f-m only, female player).
- Forecast (agent B's news 194 is about 暦の上の入梅, not tomorrow's weather; aligned with agent F's day 195 via the controller: light rain all day, heavier at the temple around noon): Sat 12 June 一日を通して小雨, お昼ごろ一時強まる所も; Sunday's heavy rain (news 196) not mentioned. The forecaster's opening 週末のお出かけ、傘は必要でしょうか repeats g-ka-question (the note's 〜でしょうか).
- Umbrella: day 189's two umbrella paths are not tracked, so ハルト's line fits both (he brings his biggest; she packs her folding one anyway; he'll check at the gates).
- Slip: c_plan option 3 (雨なら、来週にしない？) → slip_reply (the festival is only this weekend; he was looking forward to it) → c_plan_again. Partner +1 on c_plan's warm options and on c_plan_again, +1 on c_bye: +2 on every path. Romance light (楽しみにしてる／俺も).
- Times from canon 189: 九時 at いつもの改札, the 九時十二分 各駅; if the rain delays trains he LINEs in the morning; her alarm at 七時. She hangs a てるてる坊主 (tissue) in the window.
- Pins: 一時 1576100/3, 小雨 1347810, 折りたたみ 1385860 (reading override with base, else the card shows 折りたたむ), 一応 1161170/3, すべる 1208640/3, 改札 1200840/2; glosses 紫陽花まつり, てるてる坊主.
- validate warnings kept: ハルト, LINE, 紫陽花まつり／てるてる坊主 (glosses), せる (in the etiquette note).
- Sources: authored. No typed input, so no probe.

## Claude review (2026-12-27)

Read in full; the forecast agrees with day 195 (light rain all day, heavier around noon) and the meet-up details with canon 189; g-ka-question, g-sou-desuka, g-ja-arimasen natural. No changes. Set `review: ai-checked`.
