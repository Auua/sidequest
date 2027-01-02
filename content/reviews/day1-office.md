# AI cross-check: day1-office

prompt: content/REVIEWING.md · input: review/day1-office.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

Before the run below, three attempts on 2026-11-29 failed: no model in the chain answered (timeout and 503 on the first, 429 quota or rate limit on the next two).

## Gemini run 2026-11-29 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

(no findings)

## Decisions

Decided by the implementer (Claude), 2026-11-29.

Gemini (gemini-3.5-flash, a full Flash model) reported no problems. This was the first review run with the new `→ next` column and the flow check (REVIEWING.md item 8), so the edges were visible to it. An empty list is not proof, and the author self-check below found and fixed the problems that were visible. With nothing left to decide: `review: ai-checked`.

### Author self-check, 2026-11-29 (Claude, before the Gemini run that answered)
- Reading fixes found in the exported `読み` column and in a dump of the hint readings:
  - 目下 was read もっか in the ご苦労様 etiquette note. Fixed with `目下: めした`.
  - 日本 was read にっぽん. Fixed with `日本: にほん`.
  - 今お時間 was read こんおじかん. Fixed with `今: いま`.
  - 一人 was read いちにん in the lunch decline answers. Fixed with `一人: ひとり`.
  - 唐揚げ was read とうあげ. Fixed with `唐揚げ: からあげ`.
  - 正しく was read まさしく in the mail note. Fixed with `正しく: ただしく`.
  - 〇〇です in the where_env note was read れいれいです. The note now says 「〜です」.
  - Merged readings: お疲れ様, ご苦労様, 朝会 (ちょうかい, and the note mentions あさかい), ２時, 休憩室.
- Accept lists:
  - 大丈夫です is left out of both lunch lists, because it is ambiguous when answering an invitation.
  - うれしいです was dropped from the lunch yes-list, because it sounds odd as a reply on its own.
  - 了解しました to 部長 is correct Japanese, so it is accepted and branches to a short self-correction thought; it is not marked wrong.
- `ステージング` is not in JMdict, which gives 5 validate warnings. These are justified in the YAML.


### Code review round 1 (controller, 2026-11-29): outcome
These came from the controller's code review, not from Gemini. All items were applied, and Gemini was not re-run.
- **Readings:**
  - `報連相: ほうれんそう` (it was ほうれんしょう in the admit note and etiquette, and in the 朝会 etiquette).
  - `一文字: いちもじ` in `found`.
- **buchou_ack:**
  - Added to accept: はい、承知しました、見直しておきます／承知いたしました、田中さんと見直します／承知しました、田中さんと見直しておきます／はい、田中さんと見直しておきます／見直します／はい、見直します／わかりました、ありがとうございます.
  - Added to the 了解 branch: 了解いたしました／はい、了解いたしました.
- **lunch:**
  - Added to yes: いいですよ／はい、いいですよ／行きましょう／はい、行きましょう／ご一緒します／ぜひご一緒させてください／ご一緒させてください／食べたいです.
  - Added to decline: ごめんなさい、今日はちょっと／すみません、今日は遠慮しておきます／今日は遠慮しておきます／すみません、また今度で.
- **where_env:** added ステージング環境で起きてます／ステージングだけ／ステージング環境みたいです／ステージングみたいです.
- **R19 Japanese quality:**
  - M1: the 朝会 report now uses 「〜により」, 「影響はございません」 and 「今後は確認を徹底いたします」.
  - M2: both polite review requests now add 「プルリクのレビューをお願いしたいんですが。」.
  - M3: the shoulder-tap etiquette adds that 「すぐ見てください」 sounds like an order, and that 「見ていただけますか」 is softer.
  - M4: tanaka now sees the pudding 「袋に入ってるの」, so it is still kept for after work.
  - M6: the ryoukai thought now reads 「『了解』より『承知しました』のほうが…」.
  - M8: the admit line is now 「昨日の私の設定ミスでした」.
  - M9: the deployed note now says 「〜ようになる＝前と違う状態に変わる」.
- **AUTHORING.md:** added a variants checklist for typed answers.

### Controller ruling R22 (2026-11-29): outcome
A teach word must now be in the node's own text, because the review card's sentence is that text.
- greet: お疲れ様／ご苦労様 are no longer taught (they are only options).
- cause: 確認 moved to buchou_ack and デプロイ to deployed.
- ask_review: よろしい is no longer taught.
- report_buchou: 発生 moved to report. 復旧／現在 moved to buchou_ack, whose text now starts 「わかりました。現在は復旧しているんですね。」 (hints.ja and en updated). 先ほど is no longer taught.
- buchou_ack: 承知 moved to ryoukai (了解しました branch), whose text has it.
- The buchou_ack edit has not had an AI pass yet.

**Final review fixes (2026-12-12):** senses pin 本番 {1523150, sense 5} (production environment); the (teach) row now reads 'production environment', as in day8-release.
