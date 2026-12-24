# Review: day64-parents-line

prompt: content/REVIEWING.md · input: review/day64-parents-line.md

No Gemini in Build 10 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored. `profiles: [f-m]`, presentation phone. Ruling 6: his mother proposes a visit (lunch on a Saturday in February; about 四十分 by train); the date is fixed on Sunday (day 70). Ruling 8: ないといけない is also taught for all profiles in day64-new-project.
- Reads `parents_answer` (yes → h_mama_yes; think／unset → h_mama_think). Both invite_reply options are a yes and set `parents_answer: yes`, so day 70 can count on it (on the think path this is her answer now). Flag this to the controller if day 70 expects otherwise.
- worry_q: ないといけない／なければいけない／ならない／ないと／なきゃ forms for 手土産・服・敬語 → h_temiyage; a worry said without ないと (何を着ていけばいいか分からない, 緊張する, 敬語が心配) → worry_plain; 大丈夫／特にない → worry_none; ハルト uses ないといけない in both. Bare うん rejected.
- Etiquette: coming empty-handed after "don't worry about a gift" (hedged; families differ).
- Readings merged: 昼ごはん, 考えすぎる, 気にし (base 気にする), 手土産, 手ぶら, 初日.
- validate warnings kept: ハルト (name), 九時半, 四十分 (not taught), せる／V in hint notes.
- Probe: worry_q 44 answers incl. 5 wrong ones; 44/44 as intended (added なければならない and ないといけません after the first run).

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
