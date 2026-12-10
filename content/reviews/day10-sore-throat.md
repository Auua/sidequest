# AI cross-check: day10-sore-throat

prompt: content/REVIEWING.md · input: review/day10-sore-throat.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini server error (503). Try again later.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | tell_temp (accept) | The reading for ３７．２ is given as さんななに, but 37.2 in temperature is read as さんじゅうななてんに. | さんじゅうななてんに |

## Decisions

- 2026-12-10 #1 (tell_temp, bare ３７．２): applied. kuromoji read the digits one by one (さんななに); added `readings: ３７．２: さんじゅうななてんに` (Gemini's さんじゅうななてんに). ３７．２度 already had its pin. While checking the row, ３７度２分 was read …にふん; added `２分: にぶ` (分 = tenths of a degree in body temperature), so typing さんじゅうななどにぶ matches.
