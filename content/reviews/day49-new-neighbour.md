# Review: day49-new-neighbour

prompt: content/REVIEWING.md · input: review/day49-new-neighbour.md

No Gemini in Build 7 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent G), 2026-12-23. All lines `source: authored`; the grammar note's examples are Tatoeba sentences (g-you-ni-kuyou: 1009966, 140995, 114609). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sun 17 Jan, home 昼, all profiles (C T). Plan ruling 5: 中島さん (thirties) and 蓮くん (5) move into ３０４ next door; a towel with つまらないものですが (day 35). Links: back from the drill (day49-drill), 蓮くん saw its fire engine; the rubbish rules repeat day1-morning's calendar verbatim (document), and 佐藤さん's day-1 line (地域によってルールが違うので…) is what the player recalls.
- Grammar: new g-you-ni-kuyou (vault "普通形ように (kuten, niin kuin)"; the brief's file name): thought (佐藤さんが言っていたように), rubbish_ok (管理会社の人が説明したように), confirm (option: カレンダーにあるように; grammar on the choice, which has text), after (いつものように). Distinct from the existing g-you-ni-mokuteki (purpose) and g-toori-ni; the note says so. Review: g-made-ni (朝八時までに), g-te-kuru-iku (引っ越してきた), g-kata (出し方).
- Etiquette slip (noise_reply): agreeing that moving day was noisy; hedged (real ongoing noise is raised politely another time). noise_again offers the two good replies. The option `en` doesn't flag the slip.
- Branches (R15): gift_thanks — a polite first refusal (いえ、そんな、いいですよ／お気遣いなく／いただけません) → gift_insist (ほんの気持ちですから), rejoins; rubbish_q — the next day only (火曜日です／次は明後日の火曜日です; today is Sunday) or 金曜日 only → rubbish_one, where 中島さん reads the second day off the calendar.
- Plain ありがとう to a new adult neighbour is rejected (probed, by design); 蓮くん is answered in plain speech in a choice (both options plain; the hint explains why).
- Pins: しるし 1168060 s5 (token of gratitude), 助かる s3, ふわふわ s2 (fluffy), にぎやか 1463480 s2 (lively voices). Readings: 蓮 れん (はちす otherwise), 何曜日 なんようび, 何でも なんでも, 明後日 あさって, 管理会社 (merged), room numbers digit by digit (さんまるよん, as ３０５ in day14).
- Probes (real JMdict, /tmp/sidequest-day49-new-neighbour, not committed): 86 probes (45 gift_thanks, 41 rubbish_q), wrong ones included. First run 78/86 (ご丁寧にどうも, 〜。いただきます, いいんですか, 火・金, 火曜日、金曜日, 週二回, あさって); all added; final 86/86.
- Length: 22 nodes; 18 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. The rubbish calendar matches day 1. Set `review: ai-checked`.
