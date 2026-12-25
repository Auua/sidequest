# Review: day146-town-tour

prompt: content/REVIEWING.md · input: review/day146-town-tour.md

No Gemini in Build 21: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: station-shops` 昼 (ruling 7; C T), backdrop switches to `bike-shop` at p_shop. Sat 24 Apr, 十一時 (the day145-ramen arrangement). 30 nodes (with the end), 31 teach words (a long walk; trim if the controller prefers ~20).
- News 146 as the controller gave it: 春まつり Sat–Sun, one 福引き ticket per ¥1,000, first prize a ¥10,000 voucher (the poster). The ¥14,100 purchase gives fourteen tickets; the prizes (thirteen tissues, one ¥500 voucher) are my choice — the news names only the first prize.
- Bring-back targets, every path, all-profile nodes:
  - g-douyatte-dono (day5-aquarium-plan: a date's route): f_how (自転車屋さんまで、どうやって行くんですか), st_which (どの自転車がいいんだい), advise (choice text: どの自転車がいいと思いますか), f_reg (防犯登録って、どうやってするんですか).
  - g-ichi (day7-100yen: a shelf): p_route (いちばん奥), p_yaoya (パン屋の隣が八百屋さん), p_post (八百屋の前には、郵便局), st_used (店の横), st_reg (サドルの下), f_letter (八百屋さんの前); the typed post_q drills it.
- New canon (the 商店街 layout, so far unset): the 福引き tent at the station end; 駅前のパン屋 just inside on the right; the 八百屋 next to it; the post office opposite (前) the 八百屋, a red postbox by its door (counters shut on Saturday); 雑貨屋 and a clothes shop further on; the 自転車屋 at the far end. 藤井さん's bike: used クリーム色 シティサイクル, 26インチ, no gears, 一万二千円; 防犯登録 六百円 (the old owner's registration already cancelled by the shop; 車体番号 under the saddle); wire lock 千五百円; her own helmet from 仙台; total 一万四千百円. Her father did the paperwork for her 仙台 bike. She posted a letter to her grandmother in 仙台.
- Advice choice: all three options lead to her trying all three bikes and picking the cream one (light, within ¥15,000), so her choice matches days 135/145 whatever the player said.
- Etiquette: push option 3 (ride through the crowd) → push_slip (the 店長 from his door) → push_again.
- Typed post_q: 八百屋（さん）の前／向かい／向かい側 × short endings (present and past), also パン屋の隣の八百屋の前. Probe with the real dictionary: 40 answers × 2 profiles (incl. 18 wrong: パン屋の隣, 自転車屋の隣, 入り口, わかりません, はい, 商店街, 郵便局です, 八百屋です, 八百屋の隣, パン屋の前, 駅の前, 八百屋の後ろ, 奥, 忘れました, あそこ, 八百屋の中, 右), 0 mismatches.
- Pins: 前 1392580/2, 奥 1214600/1, 横 1180570/4 (beside), 決まり 1609660/2 (settlement), 降りる 1589500/2 (get off), にぎやか 1463480, 焼きたて 1350590, 福引き 1602540; glosses for 防犯登録 and 車体番号. Readings: クリーム色 くりーむいろ, 間 あいだ, the amounts and インチ sizes merged.
- Validate warnings kept: the merged amounts, dates, sizes, 三段変速, 自転車屋さん, ずらりと (not taught), せる ×2 (乗らせて, こわがらせて; furigana right).
- Male players: p_route has a male ending (あるんだ); the push choices have identical male variants (no first person; kept for symmetry, harmless).

## Claude review (2026-12-25)

- `f_ride`: 藤井さん reported her test rides in the past tense to the player standing beside her → narration (藤井さんは、三台とも…乗らせてもらった) and her verdict in quotes.
- 31 teach words is over the ~20 guide; kept, as the walk introduces the shopping street once.
Set `review: ai-checked`.
