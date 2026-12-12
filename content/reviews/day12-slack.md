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

### Post-review edits (language review 2026-12-12, no new Gemini run)
- Typed answers widened, probed with the real dictionary:
  - monday: 月曜日に, 来週月曜日から, 週明けの月曜日から; 出社予定です, 出勤（する）予定です, 〜できると思います, 復帰できそうです／できます,
    仕事に戻れそうです, 行けます／行けそうです; おかげさまで熱が／体調も leads; the よろしくお願いします tails. The Sunday branch
    also takes またご連絡します and 日曜日にまたご連絡いたします.
  - thanks: いただきまして and くださいまして, the lead 鈴木さんのことで, お心遣いいただいて, 頼んでくださり, and 感謝いたします／
    感謝しています／本当に助かりました. thanks_plain also takes いろいろ and 鈴木さんの件、. The unreachable branch entry was removed.
  - suzuki_answer: ちゃんと, 週末くらいは, 鈴木さんも with the てね／てください forms, 仕事のことは忘れてゆっくり休んで, the leads 大丈夫／
    ないよ, and 良い with よ／です／と思います. suzuki_none also takes 特に準備しなくていい, 準備は特にいらない, 特にないかな and
    大丈夫だよ。ありがとう.
- 田中's channel line now reads {player}さんが戻るまでは (月曜日までは read oddly on a Friday evening).
- sent: 読み直してから、送信した。少しして… (the hint now matches the text's timing).
- The 予定 teach moved from unsure to suzuki_dm, which is on the main path.
- The slip option's en dropped "whole".
- dm_buchou adds 今日もゆっくり休んでね.
- g-go-itadaku: the ご／お rule is hedged (多くの場合) and gives the お電話いただき exception.

**Final review fixes (2026-12-12):** readings key いいえ→いいえ so いいえないよ is not split into 言う + 得る.
