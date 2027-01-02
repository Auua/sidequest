# Review: day22-handover

No Gemini in Build 4 (Anna, 2026-12-23): the controller's language review goes below the author notes.

## Author notes (agent C, Claude Opus, 2026-12-23)
- Sources: all lines `source: authored` (office handover talk; no fitting Tatoeba lines). Grammar-note examples from Tatoeba (195469, 8738695, 8584134, 173416, 78324) plus one authored line each.
- Scene: Mon 21 Dec after lunch; 仕事納め Mon 28 Dec, holiday 29 Dec – 3 Jan (news day 29). The day-15 countermeasures: the 手順書 item is done (鈴木さん, day 17), the old batch is stopped but still on the server (new canon) and must go 年内. The server certificate expires 一月二日 (inside the holiday), so it must be renewed by the 28th (schedule maths checked). The search screen (5 s → 3 s, goal 1 s) is the まだ＋adj item and waits until after the holiday. 鈴木さん's tests: まだ書いています. Day-20 continuity: she asks 鈴木さん for his address for her 年賀状.
- Grammar: g-mada-koutei (new, vault "まだ＋myönteinen (yhä, edelleen)") and g-nakute-wa-naranai (new, vault "～なくてはならない・～なくてはいけない (pakko, toinen muoto)"); review g-mou-mada, g-nakute-mo-ii, g-mada-te-inai (contrast at suzuki_addr: まだ一枚も書いていません).
- Typed: ask_batch (まだ残っています; the negative まだ消していません／まだです → batch_neg, where 田中先輩 says まだ残っている), ask_search (まだ少し遅いです; bare facts 三秒です／速くなりました → search_plain, where she says まだ遅い), ask_cert (二十八日までに更新しなくてはいけません, all なくては／なければ／ないと forms and deadline phrases; plain 更新します／しておきます → cert_plain, where 田中先輩 says なくてはならない).
- Etiquette: offer option 3 (鈴木さんには、まだ無理だと思います in front of 田中先輩) → offer_again with the two others (each with ごめんなさい).
- Pins: 引き継ぎ 1601670, 切れる 1384860 s6 "to expire", 更新 1279370, 画面 1197610, 障害 gloss (as day15), 一年目 gloss (as day17); readings 止め とめ (base 止める), 二人 ふたり, 一週間 いっしゅうかん, 間 あいだ, 一番上 いちばんうえ, merged dates.
- Probes (real JMdict, f-m and m-f, /tmp/sidequest-day22-handover): 129/129 as intended after one fix (added 更新しとかないといけません: the engine expands とく but not the negative とかない — possible engine gap). Intended misses: はい, もう消しました, 止めました, bare 残っています (no まだ), 遅いです, 一秒です, そうですね, 二十九日までに…, 更新しなくてもいいです.
- 25 nodes; 28 teach words (26 on the main path; trimmed from 33 toward the ~20 target, dropping 昼休み, 今日中, 動かす, お客様, 忘れる).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid, variant and hint; checked flags and canon.

**Decisions:** none needed. まだ＋肯定 (まだ残っています／まだ遅いです) is contrasted with まだ〜ていない; なくてはならない sits on real deadlines (証明書 期限 1月2日, holidays 29日–3日); the 鈴木さん slip is fair. Teach count 28: accepted.
