# AI cross-check: day1-konbini

prompt: content/REVIEWING.md · input: review/day1-konbini.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

**No Gemini run yet.** On 2026-11-29 `npm run ai-review day1-konbini` was run three times (2 tries each) and every try returned 503 from the API. The quest therefore stays `review: unreviewed` until a run succeeds and its findings are decided here.

## Decisions

(no Gemini findings to decide yet)

### Author self-check, 2026-11-29 (Claude, before any Gemini run)
- Reading fixes found in the exported `読み` column: 唐揚げ was read とうあげ (now `唐揚げ: からあげ`), 日本 にっぽん → にほん in the tray etiquette note, and the prices were read digit by digit (７９８円 → ななきゅうはちえん). Each amount now has a full reading override, so the furigana over the whole amount is right. The cost is a "not in dictionary" warning per amount (justified in the YAML).
- Prices avoid 〜四円 (よえん), which kuromoji would give as よん.
- Taught compounds that kuromoji splits are merged (エコバッグ, ポイントカード, 千円札, ご褒美). 付ける is not taught: お付け tokenizes as the noun 付け, so the teach check can't see 付ける.
- Accept lists: the decline answers (point card, warm, bag) and the yes answers (chopsticks) are separate, and the hints say which one the situation wants (no point card, lunch is for later, you need chopsticks, you have an eco bag). Plain いいえ／いえ are accepted for the point card only.
