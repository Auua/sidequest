# AI cross-check: day5-aquarium-plan

prompt: content/REVIEWING.md · input: review/day5-aquarium-plan.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | zoo_invite (1) | The reading for 行く行く is given as ゆくゆく, but in spoken casual Japanese expressing enthusiasm ("I'm in, I'll go!"), 行く is read いく. ゆくゆく means "eventually / in the future". The reading should be いくいく. | いくいくぱんだのあかちゃんみたい |
| 2 | ask_exit | Because 出口 is missing from readings overrides, 出口どこ normalizes to いでぐちどこ, which will prevent a player typing でぐちどこ from matching. | Add 出口→でぐち to readings overrides. |

## Decisions

- 2026-12-05 #1: applied. `readings: 行く行く: いくいく` (as in day1-line); the export now reads いくいくぱんだのあかちゃんみたい.
- 2026-12-05 #2: applied. `readings: 出口: でぐち`; 出口どこ／出口はどこ now normalise to でぐち…, and the test types every accepted answer in kana.
