# Review: day204-release-check

prompt: content/REVIEWING.md · input: review/day204-release-check.md

No Gemini in Build 30: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 夕方 五時〜六時, Mon 21 June (夏至; rain all day) (ruling 2; D C, no typed answer: the day's typed answer is in the morning quest). 21 nodes, 21 teach words; no variants.
- The go-live checklist with 高橋さん, written style, going to 松田さん too. Times as the controller's rulings: 七時 本番切り替え by 高橋さん from the office; 高橋さん and the player at the showroom from 九時 (check the reception screen and 予約一覧); showroom opens 十時. Added here: 前の日の夕方 all tests pass; 当日 六時半 an extra data backup (apart from the nightly 三時 backup, canon); if the switch fails, ロールバック.
- 藤井さん asks what ロールバック means (とは、なんですか; 研修 didn't cover it); 高橋さん: back to the state before the switch — on Friday, the screen reception uses now; he adds a written ※ note for 松田さん.
- Item 六 (if the screen stops): the player suggests 井上さん carries on with her own notebook (canon 179) | rings 高橋さん or the player at once; 高橋さん: put both. Slip: heading it 「井上さんが操作をまちがえた場合」 → slip_stop (高橋さん: reads as her fault; when it stops it's usually our side) → c_stop_again. The final item: ノートで続ける（井上さん）・すぐに高橋か{player}に電話・高橋がロールバック（十分以内）.
- 部長 reads it: being able to fall back on 井上さん's notebook is 心強い; ask her not to throw it away until Friday is over. The player passes it on with tomorrow's 説明書 | tells 松田さん with this list (not tracked). 鈴木さん: all his photos are in the 説明書, it just needs sending to 井上さん tomorrow morning (ruling 3). 中村さん leaving: まだ帰らないの？
- Targets (all-profile nodes, no variants):
  - g-beki: t_start (本番前に確認するべきこと), list_top (本番前に確認するべき項目, written heading), t_both (両方とも書いとくべきですわ); slip_stop (書くべきやないですわ) on the slip path; n_think has べきだろう in narration but carries only a word teach.
  - g-to-wa: fujii_ask (この「ロールバック」とは、なんですか — the note's 〜とは何ですか; written in kana so the reading is なん), note (※ロールバックとは、…に戻すことです, written).
  - g-no-question (review; the plan lists it for this quest): n_leave (まだ帰らないの？).
- Pins (checked against JMdict): 項目 1283000/1, 状態 1356730, 戻す 1535850/1, 操作 1400050/1, 心強い 1360640, 開店 1202870/2 (opening for the day), 書き出す 1343800/2 (write out), 頼む 1548370/4 (rely on), バックアップ 1098770/3 (backup), 本番 authored gloss (go-live); readings 二人 ふたり, 通っ とおっ (base 通る), いざという時 merged.
- Sources: authored (no Tatoeba sentence for ロールバック or a release checklist).
- validate warnings kept: 本番 (gloss pin), 六月二十五日, 六時半 (merged readings), せる (使うてる／待たせへん), 戻れる, お伝え.

## Claude review (2026-12-27)

Read in full; written-style checklist, 高橋さん's Kansai, ロールバックとは (g-to-wa), 確認するべき／書くべきやない (g-beki). Fixed: item 五 said 「十時：ショールーム開店」, but canon 187 has weekday slots from 九時, so it now reads 「十時：本番で最初のご予約」 (JA, EN, hint, teach word 最初 instead of 開店, pin removed; test and canon line updated). Set `review: ai-checked`.
