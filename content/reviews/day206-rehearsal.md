# Review: day206-rehearsal

prompt: content/REVIEWING.md · input: review/day206-rehearsal.md

No Gemini in Build 30: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Wed 23 June (ruling 4; C T). 29 nodes, 28 teach words; no variants (the player is polite to 井上さん, the part-timer and 高橋さん, plain to 藤井さん with no first person).
- Choices for ruling 4: video rehearsal on the demo data (kept apart since day 199) with 井上さん and an unnamed part-timer (speaker label パートの方; 井上さん introduces her humbly as パートの者, uchi/soto). The sheet ①–④. A real customer arrives in the middle of ①. While waiting, 藤井さん suggests doing ③ (two mail cancellations in Saturday's 十一時 slot, one waiting); 高橋さん and 鈴木さん press at once, so the slot shows 「待ち　－１人」 (the seed of the day-207 last bug: two cancellations in the same second). 井上さん does not see it. Typed: the green 保存 button, bottom right (canon 194). The report to 高橋さん is polite (ただ、…) because the note says だけど is for family and friends; だけど is in the player's own narration.
- Slip: c_wait option 3 (asking 井上さん to finish ① before her real customer) → slip_wait (お待たせするわけにはまいりません) → c_wait_again.
- Targets (all-profile, no variants): g-saichuu n_customer (説明している最中に), inoue_sorry (練習の最中に、申し訳ございません), takahashi_tomorrow (本番の最中に…出たら); g-aida-ni n_wait (席を外しているあいだ、…ずっと), fujii_idea (待っているあいだに、③を), fujii_check (待っているあいだに、…確かめた); g-dakedo n_after, close (narration). New situations vs day128, day91, day126.
- Pins: 映る 1173710/1, 押す 1180470/2, 気のせい 1221750, パート 1100810/2 (part-timer); glossed 本番 (go-live), 枠 (slot), リハーサル, 予備日, 席を外す, 予約一覧, 入力画面. Readings: 説明書, 気になる, 気のせい (merged), times and dates, 山田次郎, 席を外して (base 席を外す).
- validate warnings kept (listed in the header): glossed merged words, merged times/dates, ①〜④, お待ち, せる, 本当は.
- Sources: all authored.
- Probe (real JMdict, f-m): part_ask 50 inputs — 右下の緑のボタンです, 緑のボタン(です), 保存(ボタン)(です), 保存のボタンです, 「保存」です, kana ほぞんです／みどりのボタンです, 〜を押してください／押していただけますか／押していただければ大丈夫です／押します／押せば大丈夫です, 最後は、／最後に、 in front, 右下にある緑のボタンです, 保存って／と書いてあるボタンです, fillers: all accepted; 取り消し(ボタン)です, オレンジのボタンです, 赤いボタンです, 手帳から入力です, 左／右上のボタンです, 閉じるボタンです, キャンセルです, わかりません, はい rejected. 0 unexpected.

## Claude review (2026-12-27)

Read in full. 井上さん business keigo (パートの者 for her own staff), 高橋さん Kansai with 僕, 藤井さん polite. 説明している最中に／練習の最中に／本番の最中に (g-saichuu), 席を外しているあいだ／待っているあいだに (g-aida-ni), だけど in narration (g-dakedo) natural; the player's report to a senior uses ただ、 as the note advises. The −1 sighting sets up day 207 and matches day 208 (the manual by the PC). No changes. Set `review: ai-checked`.
