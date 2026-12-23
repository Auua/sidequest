# Review: day24-standup

No Gemini in Build 4: the controller adds the language review and its decisions below.

## Author notes (Claude, Opus, agent D, 2026-12-23)
- Sources: all lines `authored`. The g-to-iimasu note examples are Tatoeba 1362946 (「愛してる？」と言いました), 100004 (彼は忙しいと言いました), 10937154 (彼はそうだと言いました).
- Story: Wed 23 Dec, the 10時 朝会 (day 1). Her memo of 小林さん's call (Tue 22 Dec, 4時) shows his two sentences before she is asked; 鈴木さん's chat (train late, 十時半ごろ) shows before 部長 asks about him. 部長 ends with 明日はイブですから、残業しないで、みんな定時で帰りましょう, set up for day25-leave-on-time (定時 = 六時, ruling 1, named in the note).
- Grammar: g-to-iimasu (new note, vault "普通形と言います (lainaus)"; the validator checked the id against the vault): memo (the 「」 quotes), client_ask, client_plain, buchou_client (と言っていませんでしたか), suzuki_plain. Typed targets: client_ask (小林さんは「年明けに確認します」と言いました, or plain 確認すると言っていました) and suzuki_report (「明日は定時で帰りましょう」と言っていました). Review: g-to-itte-imashita's 普通形と言っていました in suzuki_ask's options (not linked again).
- Register: 部長 polite to the team; her reports in です／ます; おっしゃいました／おっしゃっていました accepted (client, 部長) but not required, since 言っていました is common reporting inside the team.
- Branches (R15): a report without と言う (〜そうです, 〜とのことです, the bare content) is correct Japanese and goes to client_plain／suzuki_plain, where 部長／鈴木さん repeat it as a 「」 quote with と言った, then rejoin.
- Slip: suzuki_ask option 3 (guessing 鈴木さん overslept) → etiquette note (report what he told you; hedged for joking among close colleagues) → suzuki_again with only the two good reports; buchou +1 only on a first good report.
- Readings checked in the export: 朝会 ちょうかい, 取引先 とりひきさき (merged), 年明け としあけ, （火） か, 午後四時 ごごよじ, 十時半 じゅうじはん, URL ゆーあーるえる, 今年 ことし, 明日 あした. Cards: 確認 "confirmation, verification", 着く "to arrive at", イブ "eve (esp. Christmas Eve)", 定時 "fixed time, regular time".
- Probes (real JMdict, f-m, /tmp/sidequest-day24-standup, not committed): 80/80 as intended (40 per typed node, incl. wrong dates, the URL alone, ありません, 何も言っていませんでした, 今日は定時で…). One fix round: 明日は早く帰りましょう／帰ろうと言っていました added to suzuki_report.
- Length: 19 nodes, 22 teach words.

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid and hint; checked flags (gift_item, gift_wrapped) and canon.

**Decisions:** none needed. 小林さん (`client`) and the 年明け check line up with day29-shigoto-osame; 普通形と言っていました is drilled twice with a plain-quote branch; the 寝坊 slip is fair.
