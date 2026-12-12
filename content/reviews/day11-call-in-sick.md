# AI cross-check: day11-call-in-sick

prompt: content/REVIEWING.md · input: review/day11-call-in-sick.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | reason (accept) | The reading of ３８度 in the accepted answers reading list is given as さんはちど (e.g., さんはちどのねつがあります, ねつがさんはちどあります) instead of the standard reading さんじゅうはちど. | Change さんはちど to さんじゅうはちど in all readings for ３８度. |
| 2 | fever_q (accept) | The reading of ３８度 in the accepted answers reading list is given as さんはちど (e.g., さんはちどあります, ありますさんはちどです) instead of the standard reading さんじゅうはちど. | Change さんはちど to さんじゅうはちど in all readings for ３８度. |
| 3 | greet (accept) | The prefix list contains 'おはようございます。朝早くから', which when combined with cores starting with '朝早くに' or '朝早くから' creates unnatural, repetitive sentences like 'おはようございます。朝早くから朝早くに申し訳ありません'. | Remove 'おはようございます。朝早くから' from the prefix list in greet (accept). |
| 4 | bye (accept) | The prefix list contains 'ご迷惑をおかけします。', 'ご迷惑をおかけしてすみません。', and 'ご迷惑をおかけして申し訳ありません。', which when combined with core options starting with 'ご迷惑をおかけ...' generate duplicated, unnatural sentences like 'ご迷惑をおかけしてすみません。ご迷惑をおかけしてすみません。'. | Remove 'ご迷惑をおかけします。', 'ご迷惑をおかけしてすみません。', and 'ご迷惑をおかけして申し訳ありません。' from the prefix list in bye (accept). |

## Decisions

- 2026-12-10 #1 (reason accept, ３８度 read さんはちど): **applied.** Added `３８度: さんじゅうはちど` to `readings:`. While checking the row I also found ３８度４分 read …よんぷん and added `４分: よんぶ` (body temperature, as `２分: にぶ` in day10-sore-throat).
- 2026-12-10 #2 (fever_q accept, same reading): **applied** by the same `readings:` pin.
- 2026-12-10 #3 (greet prefix おはようございます。朝早くから doubles the core): **applied.** Removed it, and also おはようございます。すみません、 (it made すみません、朝早くにすみません).
- 2026-12-10 #4 (bye prefixes ご迷惑をおかけ… repeat the core): **applied.** The apology prefixes (and すみません／申し訳ありません) moved to a second grid whose cores are only thanks or closings, so no phrase repeats. The same check found 助かります。助かります and ありがとう、ありがとう in thanks; that grid was split the same way.

### Edits after the language review (2026-12-10, no new Gemini run)
- Typed accepts widened at every input (greet, reason, fever_q, ask_off, buchou_tasks, who, bye, handover, thanks) per the review's list, and the big grids rewritten as block lists, one grid per lead (shared cores through YAML anchors) so the file stays readable.
- reason: reason + request in one answer now branches straight to buchou_ok; reason + plain wish (休みたいです) branches to declare_note; "a cold, and a fever too" is a main answer; since-when leads no longer combine with numbers or 熱が下がらなくて.
- ask_off: お休みしたいです／お休みしたいのですが branch to declare_note with 休みます.
- bye: grid no longer builds ありがとうございます。ありがとうございます; では／それでは closings and 結果がわかったらご連絡します added.
- Text: g-nakereba-naranai pattern (ない → なければ); ask_off note V（さ）せていただく; buchou_ok 〜休まなければならないことになってるから; f-m think 熱も上がったし、ハルトにも言われたし、今日は会社を休もう; buchou_suggest leads with "rest" (fits both branches); dropoff drink taken from the fridge; etiquette note adds that no word after the start time makes people worry.

**Final review fixes (2026-12-12):** senses pin ひく: { id: 1169250, sense: 6 } ("to catch (a cold)"), so 風邪をひく no longer shows 引く "to pull".
