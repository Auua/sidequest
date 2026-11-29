# AI cross-check: day1-line

prompt: content/REVIEWING.md · input: review/day1-line.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

No Gemini run has answered yet. Two attempts on 2026-11-29 both failed: in each one no model in the chain answered (429 quota or rate limit on gemini-3.8-flash and gemini-3.5-flash, 404 on gemini-flash-lite-latest). The quest therefore stays `review: unreviewed`. Re-run `npm run ai-review day1-line` once the quota resets.

## Decisions

Decided by the implementer (Claude), 2026-11-29.

There are no Gemini findings to decide yet. Only the author self-check below has been done.

### Author self-check, 2026-11-29 (Claude)
- Every 読み cell in the export and a dump of every hint, option, etiquette and accepted-answer reading were read. Fixes:
  - LINE was read ぃね. Fixed with `LINE: らいん`.
  - 行く行く was read ゆくゆく. Fixed with `行く行く: いくいく`.
  - 家 in 「もう家？」／「家だよ」 was read いえ. In casual speech this is usually うち, so it is fixed with `家: うち`.
  - 日本 was read にっぽん in the stamp_out note. Fixed with `日本: にほん`.
  - 既読 had no reading for 既. 既読 and 既読スルー are merged (きどく／きどくするー).
  - Merged so that the popup and review card show the whole word: 晩ご飯, 今週末, 来週末 and 急に. 来週末 has no JMdict entry, so validate warns about it. The furigana is right.
  - The tests assert all of these readings.
- Validator warnings kept, with the reasons in the header comment: ハルト (a name), LINE (the app name), ステージング and 来週末.
- Accept lists. The AUTHORING variants checklist was applied to each input:
  - **weekend:** being free goes to `plan`. Being busy (予定ある／空いてない／今週末はちょっと／用事がある) branches to `busy`, and then to `plan_next` (next weekend). A polite です／ます answer (空いてます, 暇です, 大丈夫です) branches to `keigo_tease`. 大丈夫／大丈夫だよ count as "I'm free" here.
  - **plan / plan_next:** yes (行きたい／行こう／いいね／いいよ／ぜひ／楽しみ…) goes to `date_set`. The common casual declines (やめとく／また今度／遠慮しとく／行けない) branch to `date_later`. 大丈夫 is in neither list: after 一緒に行かない？ it can mean yes or no. A test checks this.
  - **bug_fixed, dinner_q, sleepy:** each has only one direction. bug_fixed and dinner_q also accept polite forms (直りました, 肉じゃがです). They are a little distant to a partner, but they are still correct.
- Flow: pudding_react was changed to 「え、もしかしてコンビニの新しいやつ？」. The old line said 「それ、…新しいやつじゃん！」, which only fits the photo option. The text option does not show him the pudding.
