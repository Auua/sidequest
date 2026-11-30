# AI cross-check: day2-date-plan

prompt: content/REVIEWING.md · input: review/day2-date-plan.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-11-30 (gemini-3.6-flash)

Answered by gemini-3.6-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.5-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.7-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | ask_time (accept, branch 1) | The reading for １９時半 (19:30) is listed as いちきゅうじはん instead of じゅうくじはん. | じゅうくじはん |
| 2 | ask_time (accept, branch 4) | The reading for １８時半 (18:30) is listed as いちはちじはん instead of じゅうはちじはん. | じゅうはちじはん |

## Decisions

- 2026-11-30 #1 (１９時半 read いちきゅうじはん): **applied**. kuromoji splits 〜時半 as digits + 時半, so the 〜時 readings did not reach it; ７時半 was also read ななじはん. Added `readings:` for ６時半, ７時半, １８時半, １９時半; the test checks ７時半, ６時半 and １９時半.
- 2026-11-30 #2 (１８時半 read いちはちじはん): **applied**, same fix.
- Author's own pass after the run (not from Gemini): too_early 「ごめん、俺が明日６時半まで仕事なんだ」 → 「ごめん、俺、明日は６時半まで仕事なんだ」 (が sounded contrastive, as if someone else were free).
- Re-validated (0 errors; kept warnings justified in the quest header), re-exported, `review: ai-checked`.
- Task review round 1 (controller's language check, not Gemini): aq_this rewritten (no longer contradicts itself), 8時半／20時半 accepted (→ time_830, date_time 20時), 〜から／〜以降 time forms added, italian's reason is now "too late to book for tomorrow", hint and note wording, g-masen-ka's 〜ましょう rule softened.
