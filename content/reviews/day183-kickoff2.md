# Review: day183-kickoff2

prompt: content/REVIEWING.md · input: review/day183-kickoff2.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 二時, Mon 31 May (ruling 2; C T). 28 nodes, 20 teach words; no variants (the player speaks polite／humble to the client, in options and in quoted narration, with no first person).
- Choices made for ruling 2: the slip is saying a quick look at the notebook was probably fine (c_privacy option 2 → slip_reply → c_privacy_again, two careful replies). How the notebook entries move: from go-live (25 June) new waiting customers go on the screen only; the old pages stay paper until those customers' dates pass, in reception's locking drawer. Added: 松田さん will be at reception from the morning on the 25th.
- Targets: g-you-to-omotte-iru on p_send (the player's plan, quoted narration: 水曜日までにまとめて、お送りしようと思っています), inoue_plan (手帳には書かないようにしようと思っています), inoue_old (紙のままにしようと思っています), matsuda_last (私も朝から受付にいようと思っています) — all plans thought out beforehand, new vs day21/day34. g-ukemi-mochinushi on inoue_peek (お客様に手帳をのぞかれてしまったんです) and t_mine (自分の電話番号を知らん人に見られたら) — new vs day5 (bag stolen) and day148 (slot taken). Every path passes all six nodes; no variants.
- Typed (type_check): when 大川商事 reviews the design. Accept: both days as dates (三日と四日, 三日から四日まで, with 六月／今週の) or weekdays (木曜日と金曜日), or the deadline (四日まで／金曜日まで), plain, です, and request forms (〜でお願いします, 〜にご確認いただけますか). Branch b_one: one day alone (三日／四日／木曜日／金曜日, 三日から) → 高橋さん gives both days. 水曜日 (the send day), 二日, 七日, 二十五日 in neither.
- Probe (real JMdict, scratch script): 44 inputs incl. digits (3日と4日です, 4日までです), kana (みっかとよっかです), fillers, wrong days → 0 mismatches.
- Pins: まとめる 1440930/1, しまう 1305380/3 (put away), のぞく 1470840/4 (sneak a look), 途中 1582200/2 (partway), 過ぎる 1195970/2 (time passing), どうしても authored gloss (inevitably). Weekday abbreviations （水）（木）（金）（月）（火） pinned すい／もく／きん／げつ／か (no other lone use).
- validate warnings kept: お忙しい, お送り (polite prefix split), せる (させていただく), 六月二日 (merged date), 防げる (potential; not taught), どうしても (authored-gloss pin).
- Kansai for 高橋さん: 知らん, やったら, 開けへん, 閉じとけます, 取ってありますんで, 切らはる, 書いときましょ.
- Sources: all authored.

## Claude review (2026-12-27)

Read in full; g-you-to-omotte-iru (four nodes) and g-ukemi-mochinushi (手帳をのぞかれた) natural; the privacy reason and the paper pages in the locked drawer are good canon. p_send now says only the waiting-count design goes on Wednesday (D's day185 sends that alone; the notebook screen's design follows); matsuda_last 「井上はいつも、ああなんです」 → 「受付は、いつもこんな感じでして」. EN updated. Set `review: ai-checked`.
