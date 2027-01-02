# Review: day51-kohai-overwork

prompt: content/REVIEWING.md · input: review/day51-kohai-overwork.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-23. All lines `source: authored`; the new grammar notes' examples are Tatoeba sentences (g-shieki-ni-wo: 141717, 82954, 106145; g-baai-ja-nai: 10002432, 10300405, 11580291). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Tue 19 Jan, 九時, office, all profiles (story ruling 3). 部長 and 田中先輩 have gone (田中先輩 comes in early tomorrow to set up the demo). 鈴木さん has stayed last every night (Fri, Mon, tonight) on the demo's test items and has been stuck alone for an hour on one case: two customers booking the last free slot at the same moment (a realistic booking-system question, and 田中先輩 built that logic). She tells him it's no time to apologise / worry alone, has him send his list to 田中先輩, and decides whether he goes home now.
- Slot order: on day 51 I put day51-eyes (夕方) before this quest (夜), not the plan table's order (task 5 before 6), so the times run in order; this quest says she came back from the 眼科 at 六時半 only in the header (no line depends on it).
- Grammar: new g-shieki-ni-wo — look (部長が鈴木さんにテストの項目を考えさせた), tanaka_ok (鈴木さんに送らせてくれて), close (鈴木さんにリストを送らせて); typed in reply, to 田中先輩 (a senior about a junior: natural). To his face she asks (request: 送ってもらえますか／送って聞いてみましょう), per the brief and the note's last point. New g-baai-ja-nai — suzuki_sorry (僕が帰っている場合じゃない), tell_plain, stay_late (遠慮している場合じゃない); typed in tell. Review: g-sasete-moraemasen-ka (sent_done: やらせてもらえませんか), g-nakucha-nakya (suzuki_sorry: 終わらせなきゃ).
- Etiquette slip (ask_him): まだ終わらないんですか？ (sounds like calling him slow) → ask_again with the two good questions. Option `en` neutral ("still not done?").
- Branches (R15): tell — plain encouragement (一人で悩まないでください, 謝らなくていいですよ, 気にしないでください) → tell_plain (her thought with 場合じゃない). reply accepts 送らせます, 送ってもらいます and 鈴木さんから／が送ります in one list (same direction), and 送らせました (he is sending it as she types).
- Flag: `kohai_home` = sent (home now, after 田中先輩's 早く帰ってね) | stayed (thirty more minutes with her; he asked やらせてもらえませんか). Both via home_choice option effects; no etiquette there. Later quests: unset → treat as sent.
- 田中先輩's messages are `style: document` chat lines (【チャット】田中先輩), as day24-standup does; casual (お疲れ様, どうなってる？, 了解！).
- Pins: 止まる 1310620 s2 (to come to a halt; the lookup gave 思い返す), 助かる s3, 正直 s2 (honestly), しょぼしょぼ s2 (bleary eyes), 抱える s2, 番 2022640 s2 (one's turn), 枠 authored gloss "slot (a bookable time slot)" (validate warns 枠 "not in dictionary": kuromoji's token doesn't hit the entry; the gloss covers the card). Readings: 一人 ひとり, 二人 ふたり (kuromoji gave いちにん／ににん), 満席, 毎晩, 仕組み, 一時間, 三十分.
- validate warnings kept: せる／させる (causative auxiliary), 枠 (see above), 本当は (in a hint).
- Probes (real JMdict, /tmp/sidequest-day51-kohai-overwork, not committed): 72 probes (40 tell, 32 reply), wrong ones included. First run 69/72: added 〜場合じゃないです (no よ; ですね strips to です), particle-less リスト送らせます, and 送らせました. Final 72/72.
- Length: 22 nodes; 20 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
