# AI cross-check: day3-ramen

prompt: content/REVIEWING.md · input: review/day3-ramen.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-01 (gemini-3.5-flash-lite)

Answered by gemini-3.5-flash-lite after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.5-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.7-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.6-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

> **Lite model.** gemini-3.5-flash-lite is a weaker reviewer than the full Flash models; an empty or short findings list is weaker evidence. Re-run when a full model is available.

(no findings)

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-01 (gemini-3.5-flash-lite)
- **No findings to decide.** All full Flash models hit the 429 quota, so the lite model answered. An empty list from it is weak evidence; the run was not repeated (one run per quest under the spending guard). A re-run with a full model is worth doing before `human-reviewed`.

### Author self-check, 2026-12-01 (Claude)
- Every 読み cell and every `(teach)` card in the export was read. Fixes:
  - 二人 was read ににん. Fixed with `二人: ふたり`.
  - お待たせ had no JMdict entry. Taught as the set phrase お待たせしました (merged reading, pinned to 2149640).
  - なかなか showed "very, considerably". Pinned to sense 2 ("by no means; not readily"), the sense of なかなか入れない／納得できない.
  - 流れ showed "flow (of a fluid)". Pinned to sense 3 ("(step-by-step) procedure").
  - ごちそうさま pinned to sense 1 ("thank you (for the meal)"); 預かる pinned to sense 1 as in day2-parcel.
  - 食券機／食券制 merges were dropped (no JMdict entries); kuromoji keeps 食券 as its own token, so the card still works.
  - たまに (treat_insist) was dropped as a teach word: in たまには it is not a token of its own.
- Native-editor pass over every line: register checked per speaker (店員 接客敬語: お預かりします, お好みはございますか, お選びいただけます, お気をつけください, お越しくださいませ; 田中先輩 casual-polite with 私; the player です／ます to the 先輩). 大盛りにしなくていい？ is the casual 〜なくてもいい used as a gentle "you sure you don't want…?", which the note says. The etiquette notes are hedged (most shops: ticket first; some busy shops seat you first; no bill in a ticket shop).

