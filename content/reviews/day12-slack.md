# AI cross-check: day12-slack

prompt: content/REVIEWING.md · input: review/day12-slack.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-12 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | end_line | Profile inconsistency: in profile f-m, the line mentions telling Haruto (ハルトにも、月曜日から会社に行けそうだって、知らせておこう。), but in m-m (where the partner is also Haruto) and in f-f / m-f (where the partner is Yui), the partner is completely omitted and replaced with '月曜日に向けて、今夜も早めに寝よう。'. If informing the partner is intended, m-m should mention ハルト and f-f/m-f should mention ユイ. If not intended, f-m should match the other profiles. | Either unify f-m with the other profiles: 「パソコンを閉じた。窓の外は、もう暗い。月曜日に向けて、今夜も早めに寝よう。」 (and update hints/en accordingly), or add partner branching so f-m and m-m mention ハルト, while f-f and m-f mention ユイ. |

## Decisions

- 2026-12-12 #1 (end_line, partner line only on f-m): **not applied.** Romance content is `f-m` only by the Build 2
  global constraints; the other profiles have no partner thread in week 2 (day10-sore-throat is f-m only, and
  day11-call-in-sick / day11-clinic use the same f-m-only end-line variant). The neutral default is intended.
- Own checks before the run: 二日も in the slip option was read ににち; pinned `二日: ふつか`. Accepts probed with the real
  dictionary (scratchpad probe17.mts, ~75 answers).
