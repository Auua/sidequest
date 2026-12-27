# Review: day202-suzuki-pass

prompt: content/REVIEWING.md · input: review/day202-suzuki-pass.md

No Gemini in Build 29: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夕方, Sat 19 June; `presentation: phone` (ruling 7; P). 20 nodes, 18 teach words. No companion and no variants: the team's LINE group 「開発部」 (new canon: used for nights out; the work chat is on the office PCs, canon 123). The player's options have no first person or gendered endings, so no male variant.
- Bring-back targets, on nodes with no variant: **g-kiri** s_kiri (家に帰ってソファに座ったきり、さっきまで寝ていました — the plan's 「試験が終わったきり」 would skip the trip home, so the sofa); **g-teki** taka2 (高橋さん: 来週、みんなで本格的にお祝いせなあかんな). Both also in day202-gift-shopping.
- Facts chosen: 八十四点 (pass mark 七十点; the mock on day 166 was 七十二点), security up to 八割; the on-screen result (news 202) printed at the test centre's desk, photographed and posted. He fell asleep on the sofa at home and goes to まるや tonight for the one 生ビール (canon 193; no alcohol since 3 June, so 十六日ぶり). 部長: 胸を張って来いよ on Monday; 藤井さん brings celebration sweets on Monday; 中村さん changes the whiteboard to 「鈴木さん　合格」; 高橋さん wants a proper celebration next week (no date).
- Typed naka_ask: the score. Grid prefix {'', 得点は, 鈴木さんは, 鈴木さん、} × 八十四点 + {です, でした, だって, だった, みたいです, って書いてあります／ある, だそうです, ですって, で合格です, で合格だって}, and the same with 84点: the engine does not derive digits from 八十四点 (probed with and without a `readings:` merge), so the digit forms are listed. Probe (real dictionary): 41 answers, 0 misses (七十点, 七十二点, 合格です, 八十点, 八割, 八十四 without 点, 八十四点取ったって rejected; the last is natural but outside the list — the controller may add 取った／取りました).
- Slip: reply option 3 (実は、ちょっと落ちると思ってた（笑）) → reply_slip (鈴木さん: えっ……思ってたんですか) → reply_naka (中村さん: 今日は、ほめるだけの日だよ) → reply_again (two congratulations starting ごめん、冗談).
- Pins: 胸を張る 2029360 (merged 胸を張って with base 胸を張る), 生ビール gloss "draught beer (beer on tap)" (JMdict has only "unpasteurized beer"). Readings: 飲み会, お祝い, 書きかえる (merged), 七十点, 七十二点, 八割, 一杯, 一か月, 十六日, 得点, 合格基準.
- validate warnings kept: LINE (Latin), 五時半, 七十点, 七十二点, 合格基準 (merged readings), 一回目 (not taught; furigana right), 84 (digits in accept), 生ビール (authored gloss).
- Sources: authored.

## Claude review (2026-12-27)

Read in full; 84 of 70 and security 八割 recorded; 十六日ぶりの生ビール agrees with canon (no alcohol since 3 June). 部長 called him 「鈴木」 — elsewhere he says 鈴木さん, so 「鈴木さん、おめでとう」; 高橋さん's 俺 → 僕 (his voice in days 193–201). Set `review: ai-checked`.
