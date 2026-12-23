# Review: day57-retro

prompt: content/REVIEWING.md · input: review/day57-retro.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-24. All lines `source: authored`; the new grammar notes' examples are Tatoeba sentences (g-te-bakari-iru: 154647, 92705, 86978; g-no-wa-kara-da: 167222, 120433, 167476). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Mon 25 Jan, office 昼 (after lunch, the 会議室), all profiles (D T). Ruling 1: the retrospective 部長 called that morning (day57-souvenirs-office) looks back at January: the demo moved a week earlier (day 50) but made in time; the holiday fix only a setting because she asked 小林さん about holidays early in January (day 44; 田中先輩's day-52 credit); 鈴木さん's late nights (day 51). 田中先輩 wants more test time (森課長 comes to the February test, day 54). 部長 closes: February is development for real, 納品 二月二十六日 (Fri 26 Feb). The whiteboard is the document; she photographs it for the team chat.
- Grammar: new g-te-bakari-iru (vault "～てばかりいる・～ばかり～ている (liiallinen keskittyminen)"): suzuki_sent／suzuki_stayed (残業ばかりしていました, 悩んでばかりいないで／いて), bucho_kohai (謝ってばかりいないで), write_ok, write_plain, board, close; typed write_q. New g-no-wa-kara-da (vault "～のは～からだ (syy predikaattina)"): bucho_why／why_plain, holiday, bucho_point, board (the reasons in brackets); typed why_q. Optional review: her_point option 2 デモの準備ばかりで (Nばかり).
- Flags: reads `kohai_home` (day 51): stayed → suzuki_stayed (she stayed with him; he apologises); sent, unset or other → suzuki_sent (canon: unset → sent; the list to 田中先輩 solved it). Both say 残業ばかりしていました and rejoin at bucho_kohai. Sets none.
- Branches (R15): why_q — any true reason + から (早く相談した, 協力した, 鈴木さんのテスト, 田中さんの仕組み…) → bucho_why; a reason without から (チームワークです, 皆さんのおかげです, 早く相談したので) → why_plain, where 部長 says it with のは〜からだ. write_q — a ばかり note → write_ok; a plain note (残業が多かった, 一人で悩んでいた, 相談が遅かった) → write_plain, where 鈴木さん asks for 残業ばかりしていた.
- Etiquette slip (her_point): blaming 森課長's date change in a team retrospective (hedged: people usually talk about what the team can do; the change becomes "how do we prepare next time"); her_again offers the two team points. Both her points fit the board's generic lines.
- Pins: 振り返り authored gloss (reading ふりかえり, base 振り返り), 済む s1, 余裕, 抱える s2 (to have problems), 足りる, 設定 s2 (settings), いよいよ s2 (at last), 早め s1, 本番 s3 (actual event). Readings: 会議室, ホワイトボード (merged), 一週間, 二月二十六日, names. Kept warnings: 振り返り, 二月二十六日, "B" (hint note).
- Probes (real JMdict, /tmp/sidequest-w9c, not committed): 75 probes on why_q (40) and write_q (35), wrong ones included. First run 67/75 (からだと思う, すぐに相談した, a bare から ending, チームワークがよかった, ばっかり forms missed); why_q rebuilt as reasons × endings, ばっかり added; final 74/74 (one odd probe, 悩んでばかりいて as a board note, dropped).
- Length: 24 nodes (1 branch, 1 end); 18 teach words on all paths together (16–17 on one path).

## Decisions

(controller's language review)

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
