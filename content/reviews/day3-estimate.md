# AI cross-check: day3-estimate

prompt: content/REVIEWING.md · input: review/day3-estimate.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-01 (gemini-3.5-flash-lite)

Answered by gemini-3.5-flash-lite after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.5-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.7-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.); gemini-3.6-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

> **Lite model.** gemini-3.5-flash-lite is a weaker reviewer than the full Flash models; an empty or short findings list is weaker evidence. Re-run when a full model is available.

(no findings)

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-01 (gemini-3.5-flash-lite)
- **No findings.** Every full Flash model answered 429 first; the lite model returned `[]`. As the run notes, that is weak evidence, so the author self-check below carries most of the weight. The run was not repeated (one run per the task rules; limits not raised).

### Author self-check, 2026-12-01 (Claude)
- Every 読み cell and `(teach)` card in the export was read. Fixes:
  - 厳しい showed "severe; strict". Pinned to sense 2 ("hard (to do); difficult").
  - ついで showed 次いで "next, secondly". Pinned to 序で 1345470 sense 1 ("opportunity; occasion").
  - 承知 showed "knowledge". Pinned to sense 2 ("acceptance; acknowledgment"), as in day1-office.
  - 三日／3日 (みっか), 二、三日／2、3日 (にさんにち), 30分／三十分 (さんじゅっぷん), 1時間／一時間 (いちじかん), 午前中, 月曜日, 金曜日: merged or fixed under `readings:`.
  - Remaining "not in dictionary" warnings (numbers, ③, ステージング, 出せる) are justified in the YAML comment; none is a teach word.
- Native-editor pass on every line: 部長 speaks plain and kind (〜かな, 〜ね) to a subordinate, 田中先輩 speaks です／ます to the 部長 (〜ですし、〜と思います) and casual-polite to the player, the player uses です／ます and 申し訳ありません／可能です to the 部長. The think note now adds that 工数 is often counted in 人日.
- ask_days accepts only three-day answers (and 二、三日): the line before says 三日 and the 金曜日の午前中 deadline depends on it (YAML comment on the node).
- confirm: 了解しました／了解です／了解いたしました are accepted as a branch to a short self-correcting thought; the note is hedged (many people don't mind; some business-manner guides prefer 承知しました to superiors). Bare はい is rejected.
- The over-promising option (なんとかやってみます) is not tagged as etiquette; 田中先輩 steps in and the choice comes back.

### Task review round 1, 2026-12-01 (controller's language check, applied by Claude)
- Schedule: three days from Wednesday noon end Friday evening. Option 0, buchou_ok and buchou_partial now say 金曜日の夕方まで. The release is Monday afternoon, with the staging check on Monday morning. days_reply echoes 三日 and says why the split must be in before the release. buchou_ok and buchou_partial echo with 〜なら可能、と.
- ask_days: number-prefix grids, with 三日 and 3日 symmetric, plus 程度／かと思います／かもしれません／見ていただけると助かります forms. Other estimates (一日／二日／四日／一週間) are accepted as a branch to tanaka_pad, where 田中先輩 suggests allowing three days, then the quest rejoins days_reply.
- ask_nits: number-prefix grids for 5–30分 and 1時間 (no kanji 十分, which clashes with じゅうぶん), plus もかからないと思います／あればできそうです and すぐです／すぐ終わると思います.
- confirm: bare 大丈夫です dropped. Added 承知しました。／かしこまりました。… × その予定で進めます／金曜日までに対応します／よろしくお願いします.
- Wording changes:
  - buchou_warm now thanks the player for fixing the expiry bug, instead of a hint that glossed お疲れ様 as thanks.
  - arrive now says チケットの作業 instead of 来週の作業.
  - tanaka_backup adds 私も.
  - The answer_deadline hint is hedged.
  - ryoukai says 「了解」.
  - The closing line is the same on every path.
- ついで card → ついでに (序でに, 1008050).
