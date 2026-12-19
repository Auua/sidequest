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
