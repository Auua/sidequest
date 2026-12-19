# AI cross-check: day15-incident

prompt: content/REVIEWING.md · input: review/day15-incident.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day15-incident` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.06). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus language review)
- 読み lines read: fixes made before commit: 12月14日（月） read 月 as つき twice → the date is written 12月14日　月曜日 with a merged reading じゅうにがつじゅうよっか; 車が走っている read しゃ → `readings:` 車: くるま; 手順書 split by kuromoji → merged てじゅんしょ (as in day10-pair); バッチ処理 and 注文履歴 merged (one JMdict entry each).
- Popup senses: 設定 "configuration; setup" (1386060 s2), 上書き "overwriting (data, file)" (1353430 s2), 本番 and バックアップ with the day8/day10 pins; 障害 gets an authored gloss "fault; failure; outage (of a computer system)" (JMdict has only "obstacle" / "disability"); its "not in dictionary" warning is justified in the header.
- Continuity: the release was Mon 7 Dec 14時 (day8-release, she deployed it, 部長 checked staging); the batch runs Mondays at 2時, so today (14 Dec) is the first run; backups are at 3時 on two servers (day10-pair), so today's backup is after the deletion and Sunday's 3時 backup has all the deleted rows (they were older than 7 days). The day-15 crash was Sunday 8時 with the road closed two hours, so this morning traffic is normal (an earlier draft had a police car still parked; removed). 鈴木さん reads logs (day11 引き継ぎ, day12 backup reports). 朝会 at 10時.
- Show before you expect: the log (document) shows the 2時 deletion and the 3時 backup before ask_deleted and ask_restore; 部長 says リリースが原因かどうか before the player repeats it to 鈴木さん; 鈴木さん's find (the batch) comes before ask_cause.
- Typed answers probed with the real JMdict (61 probes, /tmp, not committed): all pass except 夜中の二時に (kanji numeral; IMEs give 2時, and にじ in kana matches), left out.
- Etiquette: the greeting slip is hedged and names the social point (others covered your work), as in day13-recovered; option texts' en do not give the slip away.
- Native-editor pass: 部長 plain and kind; 田中先輩 〜ね／〜よ／〜の; 鈴木さん 僕＋です／ます; the player keigo to 部長 (申し訳ありません, 〜するべきでした). 消されたみたい／上書きされていました／消される前 read naturally for an incident in a small team.

### Post-review edits, 2026-12-19 (language review round 1, no new Gemini run)
- **Passive doer:** a thing that does something (cause or means) is now marked with で in speech and によって in writing, not に. Fixed in g-ukemi-mono (ja/en, which now separates this from the person-subject 〜に〜を消された passive) and in side_note: 「そうだね。ログを見ると、夜中の2時に、バッチ処理でデータが消されたんだね。」 This one line fits both the intransitive and the active branch. Its note now contrasts 消えた with 消された. The バッチ処理に… prefixes stay in ask_deleted as lenient accepts.
- **g-ukemi-mono:** added 〜されている (the result still holds: データが消されている).
- **Popup pins**, checked in data/raw/jmdict-eng.json:
  - の → nominalizer (1469800 s2, pos noun, as in news-day21)
  - 起きる → "to occur" (1223640 s3)
  - 動く → "to operate; to run" (1451210 s2)
  - 出る → "to appear" (1338240 s5)
  - 入る → "to be included" (1465590 s3)
  - 対応 → "dealing with; handling" (1409840 s3)
  - 悪い → "sorry" (1151260 s8). The hints that used 悪い in its other senses were reworded (よくない出来事, あなたのせいではありません, よくないことの原因).
  - 田中先輩's 「いいの、いいの」 became 「気にしないで」, so its の doesn't show the nominalizer sense.
  - Verified with a token dump.
- **Typed answers widened:**
  - ask_deleted: バッチ処理によって (accepted, not taught), 〜と思います, 全部, 12480件の注文が／注文データが12480件, 夜中にバッチ処理で, 今朝の2時に. Its branch adds 注文データが, 12480件, 全部 and バッチ処理が12480件削除しました.
  - ask_suzuki: かどうかを, 確かめて, 確認（を）お願いします, 確認してもらってもいいですか, 確認してほしいです, the grid holes, リリースのせいか, リリースが問題かどうか, and 設定（ファイル）が変わったかどうか.
  - ask_cause: テスト環境のバッチ処理, バッチ（です）, 〜ですね, バッチ処理です。リリースで…ので; branch リリースのせいです.
  - ask_restore: 〜なら戻せます, 前日の, 昨日の夜中の; branch 今朝のバックアップなら.
  - Final ね／よ and てる／ちゃう were not added: an engine change will make them optional.
- **Probes:** 99 run with the real JMdict. All pass except the kanji numeral 二時 (unchanged decision).
- **Readings:** いつも通り merged to いつもどおり (2069030); 言い直し merged to base 言い直す (1848310, "to correct oneself").
- **Notes:** buchou_noblame's note now reads 「入っていないかどうか＝入っていないか、入っているか（「ない」ほうを心配してチェックする時…）」.
- **Story:**
  - She thanks 田中先輩 for looking after 鈴木さん, keeping the day-13 plan. tanaka_hello is split into tanaka_hello → thank_tanaka (narration) → tanaka_issue; 26 nodes.
  - tanaka_batch states the 7-day rule (7日より前のデータを全部消す処理).
  - The canon now says the deleted rows were restored, not the whole database.
- **ask_cause grid:** the log's batch name (古いテストデータの削除) is in its own row, without the 削除したのは prefixes.
