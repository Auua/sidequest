# AI cross-check: day15-report

prompt: content/REVIEWING.md · input: review/day15-report.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day15-report` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.06). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus language review)
- 読み lines read; fixes made before commit: 夜中 read やちゅう → `readings:` よなか; 何だと思う read なにだ → merged 何だ: なんだ; 11時40分 read ふん → 40分: よんじゅっぷん; そのため merged (one JMdict entry, 其の為); the 12月14日 date reading as in day15-incident.
- Popup senses (export `(teach)` rows): 欄 "field (in a form); blank" (1549350 s2), 表示 "display" (1489610 s2), 渡す "to hand over; to hand in" (1444610 s3), 共有 "sharing (files, posts)" (1235240 s2); 埋める gets an authored gloss "to fill in (a form, a sheet)" (JMdict's form sense is the last gloss of 1524500 s3, after "to plug (a gap)"); 障害 and the incident pins (本番, バックアップ, 設定, 上書き) as in day15-incident.
- Continuity with day15-incident and docs/canon.md: deletion at 2時 by the old test batch, 12480 orders, the day-8 release overwrote the settings file with the staging one, found this morning through enquiries, restored from Sunday's 3時 backup after the 10時 朝会 (鈴木さん: done 11時40分, "before noon" in the incident), no one blamed, the countermeasure a staging-file check in the 手順書. The report form's 発生日時 shows the 2時 before ask_found, so 夜中の2時です branches to found_side instead of being marked wrong.
- Show before you expect: the blank form (document) before the fields are filled; her 原因 draft (document) before ask_cause; 部長's "手順でチェックしていなかった" is from this morning and the ask_measure hint repeats it.
- Grammar: …のは N です is the quest's home (coverage map): NPC clefts (suzuki_time, tanaka_help, found_side, cause_side, measure_side, buchou_reads), the report's である form (final_report), and her typed answers in ask_found, ask_cause and ask_measure (大事なのは: な before のは). Passive and かどうか reviewed in the draft and the report.
- Typed answers probed with the real JMdict (73 probes, /tmp, not committed): all as intended. After the first run 一番大切なのは／大切なのは and デプロイの前に確認／チェックすることです were added. Left out on purpose: …のはリリースです (the draft and the morning rule it out), 今朝の9時です (no scene gives a clock time), お疲れ様でした alone (mostly the stayer's line, day2-leaving).
- Etiquette: 見てください to the 部長 is hedged ("can sound like an instruction"), names the social point (asking a superior for their 確認), and the option's en does not give it away; handin_again offers only the two good options.
- Native-editor pass: 田中先輩 〜ね／〜よ／〜の, 鈴木さん です／ます, 部長 plain and kind; the player's ご確認をお願いいたします／お持ちしました／よろしいでしょうか; the report in である体 with 〜ため and 〜され、 as a real 障害報告書 would be. found_side was reworded (ここに書くのは、わかった時) for a smoother cleft.

### Opus language review (task-7-review.md), fix round 1, 2026-12-19
- Important 1: the duplicated canon sentence in docs/canon.md was removed.
- Important 2, ask_measure: added 手順です／手順書です, the 見直し forms, 手順書を変える／更新する, 確認項目／チェック項目を追加する, ステージングのファイル／設定ファイルを確認すること, 〜入っていないか確認すること, bare 確認／チェックすることです, 〜しておくこと and the …ことだと思います forms. The branch now also takes 古いバッチを消す／削除すること and (古い)バッチ処理を止めること (+だと思います).
- Important 3, ask_found: added …で発見しました, 問い合わせがあって／連絡が来てわかりました, お客様からの連絡でわかりました, 月曜日の朝です, 今日です. The found_side branch now also takes 午前2時 and 深夜(の)2時 (+でした). The kanji-numeral 二時 is left to the engine.
- Important 4, final_report 原因: it now names the staging file (ステージング用のファイルで上書きされたため) and the root cause (デプロイの手順に、ステージングのファイルを確認する項目がなかった). The English was updated to match.
- Minor 5: the filed report uses absolute dates (発見 12月14日朝…により発見, 12月7日のリリース, 12月13日 日曜日 3:00のバックアップ; 発生日時 2:00頃), with merged readings. The 対策 label is kept so it matches the dialogue. 6: write_found now quotes the final 影響 wording. 7: 件名 is now 本番環境での注文データ削除について. 8: the etiquette note says 同僚や後輩. 9: buchou_share now has 大変だったね. 10: ask_cause adds だ, テスト環境の, 古いバッチ, 古いテスト用の, 注文を消したのは, 「古いテストデータの削除」です and なんです; the branch adds the plain-form actives. 11: ask_leave adds …お疲れ様です and the ありがとうございました。／(はい、)そうします。 prefixes. 12: the opening line now reads 報告書を仕上げるだけだ. 13: hand-in option 2 and handin_again now use お手すきの際に.
- Re-probed: 116 answers with the real JMdict (the earlier 73 plus all 32 misses from the review and a few more), all as intended.
