# AI cross-check: day3-date

prompt: content/REVIEWING.md · input: review/day3-date.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-01 (gemini-3.5-flash-lite)

Answered by gemini-3.5-flash-lite after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.5-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.7-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.6-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

> **Lite model.** gemini-3.5-flash-lite is a weaker reviewer than the full Flash models; an empty or short findings list is weaker evidence. Re-run when a full model is available.

(no findings)

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-01 (gemini-3.5-flash-lite)
- **No findings to decide.** All full Flash models hit the 429 quota, so the lite model answered. An empty list from it is weak evidence; the run was not repeated (one run per quest under the spending guard, and the day's request limit is nearly used up: 39/40). A re-run with a full model is worth doing before `human-reviewed`.

### Author self-check, 2026-12-01 (Claude)
- Every 読み cell and every `(teach)` card in the export was read. Fixes:
  - 人いる (meet_outside) was read じんいる. Reworded to けっこう混んでるな.
  - 一人で／もう一人 were read いちにん. Fixed with `一人: ひとり`.
  - お連れ様 was read おづれさま and the 連れ card showed the suffix 〜連れ ("in the company of"). Fixed with `連れ: つれ` and pinned to 1559260 ("companion").
  - よく showed "nicely, properly". Pinned to sense 2 ("frequently; often"), the sense of よく来るの？
  - 会計 showed "accounting; finance". Pinned to sense 2 ("bill (at a restaurant); check").
  - 自由 (ご自由にどうぞ) showed only "freedom; liberty": dropped as a teach word. 伺う (お伺いします) and そろう (おそろいでしょうか) were dropped as teach words too: kuromoji keeps them inside お伺い／おそろい, so they are not tokens of the text (R22).
  - 二人／２人 read ふたり, 二名／２名 にめい, 何名様 なんめいさま, お一人様 おひとりさま, お二人様 おふたりさま (merged readings).
- Native-editor pass over every line: 店員 接客敬語 (何名様ですか, お一人様ですか, お好きなお席へどうぞ, お伺いします, ございますので, おそろいでしょうか, 伝票、こちらに失礼いたします, ご一緒でよろしいですか); ハルト casual male speech (俺, 〜な, 〜わ, 腹減った, うまい, 払っとく); the player casual to ハルト and です／ます to the 店員. The order answers are polite (〜をお願いします／〜をください／〜にします); the what_q answers casual decision forms (〜にする／〜にしようかな). The menu is a call-button ファミレス (pay at the レジ with the 伝票), and the drink bar is sold only as a set with a meal, so every dish × drink-bar combination it shows is orderable and a bare ドリンクバー is not.
- Etiquette: waiting at the entrance to be seated is the one slip, and its note is hedged (some places are seat-yourself). The bill has no wrong option: letting him treat, 割り勘 and "next time is on me" are all fine, and the choice's note says payment varies by couple. At the register, paying together (and settling later) is a branch, not a miss; bare はい goes there because it really answers "together?".
