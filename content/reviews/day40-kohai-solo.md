# Review: day40-kohai-solo

No Gemini in Build 6: the controller adds the language review and its decisions below.

## Author notes (Claude, Opus, agent E, 2026-12-23)
- Sources: all quest lines `authored`. g-te-moraemasen-ka note examples from Tatoeba: 124643 (電話を貸してもらえませんか), 124645 (電話を貸していただけませんか), 140361 (窓を開けていただけないでしょうか).
- Story: Fri 8 Jan, 一時, the office. His first task alone is the day-26 時差 bug (canon: one-line setting fix, testing takes time, a test goes into the 手順書, the 時間変換ツール), chosen over the day-38 reservation-screen project so nothing depends on days 38–39 written in parallel. The test case is the 九時半-at-night order from day 26's customer mail. The canon "after 3 p.m." vs day26-bug's data (21:30 shown as the next day) is not restated: the quest says only 夜九時半.
- Grammar: g-te-moraemasen-ka (new, vault "てもらえませんか・ていただけないでしょうか (kohtelias pyyntoperhe)"; validator checked the id). All four forms are in the text: 鈴木さん to her ていただけないでしょうか (suzuki_ask; she may joke that he needn't be so formal → てもらえませんか), てもらえないでしょうか (tool_ask), ていただけませんか (test_direct), ていただけないでしょうか to 田中先輩 (suzuki_tanaka); 田中先輩 quotes 「見てもらえませんか」 (tanaka_plain). Typed: test_ask (her to her junior: てもらえませんか, the other three accepted) and tanaka_ask (her to her senior: ていただけませんか, the others accepted). Review: g-sou-desu-yousou (end_line 終わりそう).
- Branches (R15): test_ask direct or casual requests (〜てください, 〜てくれませんか, 〜てほしいです, テストをお願いします) → test_direct; tanaka_ask other polite requests (レビューをお願いできますか／お願いします, 〜てください) → tanaka_plain.
- Engine note: kuromoji splits kana いただけませんか as い＋た＋だけ, so a kana accept missed a typed 頂けませんか. The 〜ていただけませんか accepts are therefore written 〜て頂けませんか (kana いただけませんか still matches through the reading; probed both). 頂けないでしょうか was fine. Worth a general fix in the matcher (not in this task's files).
- Pins: 設定 (1386060, 2, as day26-bug), つい (1008030, 3 "unintentionally"), 合う (1284430, 2 "to be correct"), 通る (1433030, 8 "to pass (a test)").
- Slip: how option 3 (taking the keyboard: 私がやったほうが早い) → hedged etiquette note → how_again with two good options.
- Probes (real JMdict, f-m, /tmp/sidequest-day40-kohai-solo, not committed): 85/85 as intended after one fix round (でも、 prefix, particle-less テスト書いて…, the 頂けませんか spelling).
- Length: 22 nodes, 20 teach words. validate warnings kept: 九時間／九時半 (merged readings), OK (hints), お忙しい (in an accept prefix).

## Claude review (2026-12-23)

Read in full; no changes. Consistent with day 26 (fix deferred to 年明け, after 3 p.m. cutoff; the 九時半 order). Engine carry-over: kana いただけませんか tokenizes as い＋た＋だけ, so kana accepts miss 頂けませんか; this quest writes 頂けませんか (matches both). Set `review: ai-checked`.
