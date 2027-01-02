# AI cross-check: day16-family-tickets

prompt: content/REVIEWING.md · input: review/day16-family-tickets.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day16-family-tickets` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.06). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus language review)
- 読み lines read; fixes before commit: 地酒 じざけ, 年末年始, Ｕターンラッシュ (full-width Ｕ, the JMdict spelling), 指定席, 窓側／通路側 (まどがわ／つうろがわ), 年賀状, 一本 いっぽん, 一枚 いちまい, ２８日, （笑） わら and LINE らいん pinned or merged; 一言 read いちげん in the etiquette note → ひとこと; 家族の間 read かぞくのま → rewritten 家族どうし. 心配しすぎなのよ tokenized badly (配し／ぎなのよ) → all_bought now says 心配いらなかったでしょ、お父さん.
- Popup senses (export `(teach)` rows): 改札 "ticket gate" (1200840 s2, not "examination of tickets"), スタンプ "sticker (in messaging apps)" (1070030 s2, not a rubber stamp), 迎える "to go out to meet" (1253190 s1, as in day3-family-line). The other 20 cards show the sense the scene means.
- Wording: 我慢できなくて、もう一本開けちゃった read as "opened another bottle" → 一本開けちゃった (the photo shows one of the two half gone); dad_keep's もう一本は is "the other one". 父's sticker is a dog, so it does not copy ハルト's bowing bear from day1-line.
- Continuity with docs/canon.md: the two bottles of 地酒 (day 9, arrived 10 Dec, meant for New Year); 母 already offered the station pickup on day 3, so 父 now says お母さんと…車で迎えに行きます. 父 did not read day7-mama-line (one-to-one with 母), so his ticket question in the group is natural whatever she told 母. mama_rush and the hints focus on the return ticket after New Year, which no earlier quest covers; the outbound is not asserted in any line. return_day 28 → offer_28 (late arrival after 仕事納め); other values and unset → day-neutral offer, so the undecided path stays consistent. 年賀状 in mid-December (posted by about the 25th to arrive on 1 Jan) is in season.
- Register: 父 writes stiff です／ます (a real quirk of some fathers on LINE; dad_thanks' note says so), 母 warm plain casual (〜のよ, 〜でしょ, （笑）) and imitates his 敬語 once (まだ一枚も書いていませんよね？) to tease him. The player answers in plain family speech; polite answers (まだ買っていません, 今から取ります) are also accepted, as a joking mirror of 父.
- Grammar: まだ〜ていない is shown twice (母: まだ買ってないの？; 母 mimicking: まだ一枚も書いていませんよね？) and produced by the player in ask_ticket (まだ買ってない and its family); the note says why まだ買わなかった is wrong, and the test rejects it. Review: もう買いましたか (g-mou-mada), 残しておきます／取っておいたほうがいい／取っとく (g-te-oku), 〜たほうがいい.
- Typed answers probed with the real JMdict (66 probes, /tmp, not committed): all as intended after one round of additions (まだ買ってなかった, 〜んです, 〜や, 忘れてた, もう予約してある, 取っておく／取ります, a trailing 笑). Rejected on purpose: a bare うん (all inputs), a bare わかった／はーい in buy_now (skips the drilled 〜とく, as in day3-family-line), まだ買わなかった.
- Etiquette: 迎えはいらない。 to a parent's offer is hedged ("can sound cold"; close families may not mind), names the social point (thanks or a short reason when declining), and the option's en ("I don't need picking up.") does not flag it; pickup_again offers only the two kind replies.
- All profiles: no partner, no gendered wording; dad_write accepts both 私にも and 僕にも.

### Post-review edits, 2026-12-19 (Opus language review, task-9-review.md)
- Important 1 applied: the four accept lists were rebuilt and widened. mama_tease got 〜てくれてよかった, おいしいならよかった, うれしい, どういたしまして, もう開けたの／飲んだの, 取っておいてね, 飲みすぎないようにね, 敬語やめてよ, お父さん、 as a prefix, a full grid 2 and a 笑 grid. ask_ticket got まだ買っていないの／です, まだ買えていない／取れていない, 帰りの切符、／帰りの分は／帰りのは, 行きは買ってある／取ってあるけど、帰りは, and まだ買っていない。今夜買う. Its branch got 往復で取ってある, もう全部買った, 往復、もう買った, and 行きも帰りも（、もう）取ってある. buy_now got the full time × 〜ておく cross, 取ってみる and 取ります, plus わかりました、. dad_write got お父さんこそ早めにね, 早めに書いたほうがいい(です), 頑張ってください and 私にも／僕にも送ってね.
- Accepts are written in full forms (取っておく, 買っていない). The probes showed that the engine does not expand 〜といてね, 〜ててよ or 〜てなかった mid-sentence, so those contracted forms are listed as well.
- うん、そうする in buy_now stays rejected on purpose, because it skips the drilled 〜ておく. The test covers this.
- I dropped the odd grid combinations (うん、もう × もう…, and お父さん、年賀状 × 無理しないでね).
- Minor 2–4: g-mada-te-inai now covers what g-mou-mada does not: 昨日は買わなかった versus まだ買っていない, まだ一〜も〜ていない, and まだ〜ている. The question form is hedged (驚いたり心配したりして聞く時). The 買わなかった claims in the note and in ask_ticket are scoped to the present.
- Minor 5: mama_rush now reads えっ、帰りはまだ買ってないの？. Minor 6: the canon bullet is reworded (父 still sends one-word replies; the outbound counts as booked; `tickets_bought` means the return ticket is booked). Minor 7: pickup option 2 and the etiquette example now say わざわざ来てもらうのも悪いから. Minor 8: the photo hint says 減っています. Minor 9: Ｕターンラッシュ has an authored gloss covering both roads and trains.
- Re-checked: probes 125/125, validate 0 errors, quest test 34/34, npm test 2359 passing.
