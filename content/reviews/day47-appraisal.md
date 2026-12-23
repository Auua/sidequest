# Review: day47-appraisal

## Author notes

Written by the implementer (Claude, Opus, agent E), 2026-12-23. No Gemini in Build 7; the controller adds the language review.

- Sources: all quest lines authored. Grammar-note examples: g-you-ni-iu tatoeba:155109, 84505, 10070779; g-to-shite tatoeba:431674, 93369; g-ukemi-direct tatoeba:155458, 231786, 13065967.
- Scene: Fri 15 Jan, 昼, the meeting room: the appraisal meeting (評価の面談) with 部長 (ruling 3: fair, warm). Day 46's self-appraisal sheet is referred to only generally (昨日書いた自己評価シート; 部長: よく書けていた), since day46-appraisal-sheet is written in parallel. 部長 looks back on last year: the release (担当として), the outage put right the same day, 森課長 thanking her at the kickoff for the year-end call (canon day 38) → praise (choice; slip 自分でもよくできたと思います → praise_again with the two others) → 鈴木さん (…に助けられた, 指導係として) → teach_q (typed ように言う: すぐ聞くように言っています; the quote form branches to teach_plain) → 部長's own boss once told him to keep his reports short (注意された; a joke about last year's long 朝会, day 37) → work_goal (speed / mentoring / tests or unset) → チームの一員として; 田中さんにも…手伝うように頼んである → the favour: tell 鈴木さん to think up the booking screens' test items by Monday's 朝会, and not to overdo it (伝えてくれる？) → at the desk (部長に頼まれたこと) → relay (typed, to 鈴木さん: 部長が、…ように言っていました) → close (今日は、部長にほめられた).
- Grammar: three new notes, linked from: g-you-ni-iu (teach_plain, buchou_young, buchou_project, buchou_ask), g-to-shite (buchou_release, buchou_suzuki, buchou_project, close), g-ukemi-direct (buchou_mori, praise, buchou_suzuki, buchou_young, desk, plain_yes, suzuki_smile, close). The player produces ように言う in both typed nodes.
- Readings/pins: 書け (かけ, base 書く), 指導係 (merged, authored gloss as day37-goals), merged 一月十五日 (date, not taught). Pins: 振り返る s2, 対応 s3, 注意 s3, 抱える s2, 無理 s5.
- Probe (real JMdict, /tmp/sidequest-day47-appraisal, f-m): 80 probes, 79 as intended after one round (added はい prefixes, すぐ聞いてって言っています, 言いました endings in the relay, テスト項目). Kept as a miss: 分かんないことがあったら… (too casual to 部長). Rejected on purpose: teach_q はい, すぐ聞きます, すぐ聞くようにしています, すぐ聞くように言われました, 聞かないように言っています; relay はい, 面談は終わりました, テストの項目を考えます, 部長に言ってください, a wrong day (火曜日), the message without its deadline, テストを (not the items).
- Relay accepts: 部長が／'' × (time × object × verb, both orders) × ように言っていました／ようにと／ように言っています／ようにって／ように言いました; 部長から × とのことです／言われました; 部長に × 言われました／頼まれました; quotes with 部長 (〜てくださいと言っていました, 〜てほしいそうです); the same plus 無理はしないようにとも言っていました. About 2,300 answers in the node. A bare request without 部長 (〜ておいてください) branches to relay_plain, where 鈴木さん asks 部長からですか.
- validate warnings kept: 一月十五日 (merged date), 指導係 (merged, gloss).
- Length: 29 nodes; 25 teach words in the quest, 23 per path (one goal line each).

## Claude review (2026-12-23)

- `buchou_young`: the joke now reads 「……でも、去年の朝会は長かったから、まだ直っていなかったみたいだね。」 (the old 「そのせいかな」 did not follow from the advice); hints follow.
Set `review: ai-checked`.
