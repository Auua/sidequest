# AI cross-check: day1-konbini

prompt: content/REVIEWING.md · input: review/day1-konbini.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

Before the run below, three earlier attempts on 2026-11-29 failed: every try of generateContent with gemini-flash-latest returned 503. The script now uses the Interactions API with a model fallback chain (controller ruling R17; see docs/ai-gemini.md).

## Gemini run 2026-11-29 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | hashi_no_p | Missing transition to `bag_p`. Without a next target, execution falls through to `hashi`, causing the clerk to ask for chopsticks a second time. | → bag_p |
| 2 | fee_p | Missing transition to `pay_801`. Without a next target, execution falls through to `bag_n`, causing the clerk to ask if the player needs a bag a second time. | → pay_801 |
| 3 | hashi_no_n | Missing transition to `bag_n`. Without a next target, execution falls through to `bag_p` (the pudding branch), leading to the wrong total price. | → bag_n |
| 4 | fee_n | Missing transition to `pay_553`. Without a next target, execution falls through to `pay_798` (the pudding branch price). | → pay_553 |

## Decisions

Decided by the implementer (Claude), 2026-11-29.

| # | decision | reason |
| --- | --- | --- |
| 2026-11-29 #1 | **Not applied** (false positive). | `hashi_no_p` has `next: bag_p`. The review export shows `→ next` only for options and accepted answers, not for line nodes, so Gemini assumed the edge was missing. The playthrough test walks hashi_spoon → (no) → hashi_no_p → bag_p. |
| 2026-11-29 #2 | **Not applied** (false positive). | `fee_p` has `next: pay_801`; tested by the `bag_p + はい` case (fee_p → pay_801 → change_199). |
| 2026-11-29 #3 | **Not applied** (false positive). | `hashi_no_n` has `next: bag_n`; tested on the no-pudding path (hashi → 大丈夫です → hashi_no_n → bag_n). |
| 2026-11-29 #4 | **Not applied** (false positive). | `fee_n` has `next: pay_553`; tested by the `bag_n + 袋ください` case (fee_n → pay_553 → change_447). |

Gemini (gemini-3.5-flash, a full Flash model) reported no problems with naturalness, politeness, readings, etiquette, hints, accept lists or English. All four findings were about graph edges that it could not see. To prevent this, REVIEWING.md now says that line nodes continue to their `next`, which the export does not show and the tests cover, so edges are not the reviewer's concern. With all findings decided: `review: ai-checked`.

### Code review round 1 (controller, 2026-11-29): outcome
All items applied.
- **A (R15):** `input` nodes got optional `branches: [{ accept, next }]`.
  - Code: schema, compiler, compiled types, issues (branch edges, teach texts) and runner (base accept first, then the branches; misses, hints and reveal unchanged).
  - The review export lists `(accept, branch n)` rows with `→ next`.
  - AUTHORING.md documents it, with the rule: two natural answers → accept both and branch.
  - Tests: schema, compiler, issues, runner and export.
- **B:** branches added:
  - warm yes → かしこまりました。少々お待ちください。 → お待たせしました。
  - chopsticks no → かしこまりました。
  - bag yes → 袋代３円いただきます。, with totals 801/553 and change 199/447.
  - point card yes → a narration fallback (no card in the wallet: 「すみません、やっぱりないです。」).
  - `register` now says the player has no card for this shop.
  - The checkout splits by pudding into bag_p/bag_n and pay_798/801/550/553, so no branch nodes are needed and the quest has exactly 30 nodes. To stay at 30, the shelf line was merged into the dessert choice, and the pudding thought moved into the buy option (「仕事を頑張ったご褒美に、一つ買っちゃおう。」).
  - The total is now the clerk's line on each pay choice, and 預かり and change share one line.
- **C:** `鶏肉: とりにく` reading added (it was けいにく).
- **D:**
  - レシートはご入用ですか (note: 「ご入用」＝いる、必要).
  - Pay option → トレー; カルトン appears only as the staff term in the note and etiquette text; セミセルフレジ is used where it applies.
  - お会計 note reworded.
  - 今は大丈夫です dropped.
  - All requested accept gaps added to the right direction.
  - Bag note: 「いりません」も通じますが、「大丈夫です」の方がやわらかいです.
  - The kanji-numeral notes (七百九十八円) were dropped: kuromoji would read 八百 as はち+ひゃく, and the amounts now carry full furigana themselves.
- **E:** Gemini re-run via the new chain (above).

### Author self-check, 2026-11-29 (Claude, before any Gemini run)
- Reading fixes found in the exported `読み` column: 唐揚げ was read とうあげ (now `唐揚げ: からあげ`), 日本 にっぽん → にほん in the tray etiquette note, and the prices were read digit by digit (７９８円 → ななきゅうはちえん). Each amount now has a full reading override, so the furigana over the whole amount is right. The cost is a "not in dictionary" warning per amount (justified in the YAML).
- Prices avoid 〜四円 (よえん), which kuromoji would give as よん.
- Taught compounds that kuromoji splits are merged (エコバッグ, ポイントカード, 千円札, ご褒美). 付ける is not taught: お付け tokenizes as the noun 付け, so the teach check can't see 付ける.
- Accept lists: the decline answers (point card, warm, bag) and the yes answers (chopsticks) are separate, and the hints say which one the situation wants (no point card, lunch is for later, you need chopsticks, you have an eco bag). Plain いいえ／いえ are accepted for the point card only.

### Controller ruling R18 (2026-11-29): outcome
- The dessert option 「仕事を頑張ったご褒美に、一つ買っちゃおう。」 used past 頑張った before the work day had started. It is now 「仕事のあとのご褒美に、一つ買っちゃおう。」 (en: "I'll get one as a treat for after work.").
- The review export now has a `→ next` column for every node, so reviewers can check the flow; REVIEWING.md asks them to check that each line flows naturally into its next.

### Controller ruling R22 (2026-11-29): outcome
A teach word must now be in the node's own text, because the review card's sentence is that text.
- dessert: ご褒美 is no longer taught (it is only an option).
- pay_*: 千円札 is no longer taught (it is only in the options).
- No text changed.
