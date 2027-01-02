# Review: day105-month-end

prompt: content/REVIEWING.md · input: review/day105-month-end.md

No Gemini in Build 15: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 夜 (ruling 8; D). The last evening of Month 3: after her bath (ten o'clock), tomorrow's shirt (slip: running the washing machine at ten, 山口さん below; timer for 七時 or hand-wash), then her notebook: five plain-form diary entries (document lines) about the 送別会 and the 米寿, 田中先輩's last day on Friday (she is surely among boxes in 横浜 now), the April role (大川商事's 担当, the 予約システム, the 年度末 report: 仕事は増える一方だ; 一人で抱え込まずに相談すれば, after 田中先輩's day-99 advice), 鈴木さん growing more dependable and a new person in April (unnamed), spring (暖かくなる一方だ; 開花 in the south, news 105; the team 花見 when it blooms), the wedding on 四月十日 (reply card already posted). f-m variants: ハルト's cookie tin on the desk; the weekend 花見 with ハルト, who makes the bento (day105-white-day). 18 nodes, 22 teach words.
- Grammar: g-ippou-da (new; vault "～一方だ (yha enemman)"): page2, page4; typed in ippou_q. g-no-dewa-nai-darou (new; vault "普通形のではないだろうか (varovainen oletus)"): page1, page2, page3 — a written-register point placed on a document slot, as the coverage map plans. Review: g-tara (page4 咲いたら, reread 読んだら), g-te-kuru-iku-henka (page3 頼もしくなってきた, 変わっていく; 入ってくる is direction and not the point).
- Typed nodes and probe (real JMdict, /tmp/sidequest-day105/, not committed; probed on m-f and f-m): 44/44 as intended. ippou_q 24 probes (仕事は／が増える一方だ／です／である, 増える一方 bare, 増えていく一方だ, kana; branch ippou_other: どんどん増えている, 増え続けている, ますます増えている, 増えるばかりだ／です; misses: 仕事は増える (the half-written line), 減る一方だ, 仕事は多い, 増えた一方だ, はい). wedding_q 20 probes (四月十日, 十日, 4月10日, ４月１０日, とおか, 十日です, 四月十日の土曜日, 来月の十日, 十日の十一時から; misses: 四月十一日, 十一時, 土曜日, 四月二日, 三月二十日, じゅうにち).
- Etiquette: laundry option 3 「今から洗濯機を回そう」 → laundry_again (timer or hand-wash).
- Sources: all authored; the g-ippou-da note uses tatoeba:11451466, 11365397, 774837 verbatim.
- Pins: 消す 1350110/2 (turn off), 抱え込む 1633980/2 (take upon oneself), 回す 1192440/1. Teach 任す (kuromoji's base for 任された) rather than 任せる. Readings: 一人 ひとり, 送別会 (merged), 四月十日 しがつとおか, 十日 とおか, 三月十四日, 一か月／三か月, 年度末, 報告書, 洗濯機, 段ボール, 花嫁, 挙式, 抱え込ま (base 抱え込む).
- Warnings kept: 三月十四日, 四月十日, 三か月 (merged for readings), 書ける (potential, in an option). Day labels use （日曜日）／（土曜日） in full: kuromoji reads a bare （日） as ひ.
- Open point: wedding_q shows the date on the invitation and asks for it back; it drills the 十日 reading more than recall. The reviewer may prefer a choice.

## Claude review (2026-12-24)

- `reread`: male variant (二月の初めの僕), as elsewhere in narration.
Set `review: ai-checked`.
