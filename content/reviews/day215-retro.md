# Review: day215-retro

prompt: content/REVIEWING.md · input: review/day215-retro.md

No Gemini in Build 31: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station away slot `showroom`, 昼, Fri 2 July, exactly a week after go-live (ruling 6; C T). 25 nodes, 37 teach words. The player (担当) and 高橋さん; 森課長, 松田さん and 井上さん in the small 応接室 (canon 162). The first week's booking numbers are left to day 211's mail (agent C) and not repeated; the only number here is the two late presses in 井上さん's memo.
- The fix (chosen, small): the waiting-list mail's deadline (canon 172: 「十四時十一分までに」) — at the very top, big, written 「午後二時十一分」. 高橋さん fixes it Mon 5 July and tests Tue 6 July. Phase 3 is 森課長's own idea only (秋から、ネット予約; 社内でも何も決まっておりません); both closing options take it back to 山本, nothing promised or priced.
- Bring-back targets, all on nodes with no variant, on every path:
  - **g-you-to-omotte-iru**: takahashi_plan (月曜日に直して、火曜日にテストしようと思っています), mori_phase3 (the plan's line).
  - **g-nara**: mori_nara (the plan's line: ネット予約なら、夜でもできます), takahashi_nara (ネット予約なら、今の仕組みもそのまま使えます).
  - **g-ba**: inoue_ba (いちばん上に、大きく出ていれば、どなたも見落とさない), matsuda_ba (ネットの予約が増えれば、受付のお電話も減ります).
- Slip: c_cause option 3 (older customers aren't used to mail, so it can't be helped) → mori_slip (rather than getting them used to it, change the mail) → c_cause_again (two remaining replies, with 失礼いたしました).
- Typed q_time (高橋さん: how to write 十四時十一分 so it is clear at a glance): grid prefix {'', 時間は, それなら, 十四時十一分なら, 十四時十一分は} × 午後二時十一分 forms (85 answers); branch without 午後 (二時十一分…, 40) → takahashi_gogo (add 午後 to be safe). `二時十一分` is a merged reading so digits match; 午後 stays a separate token so 午後2時11分 matches. Probe (real dictionary): 47 answers, 0 mismatches (ごごにじじゅういっぷん, 午後２時１１分までに, 午後の二時十一分, えっと、午後二時十一分 accepted; 2時11分, 2:11, にじじゅういっぷん to the branch; 十四時十一分, 14:11, 午前二時十一分, 午後二時, 午後二時十分, 午後十四時十一分, はい rejected).
- Pins: 振り返り (gloss), 目に見えて 2513980, 念のため 1469350/1, ずつ 2006560/2, たび 1445150 (度, not 足袋), ただ 1538900/5, 点 1441390/5, 年配 1469090/2, むっと 2597990/2 (stifling), 戻る 1535880/2; 上 read うえ (いちばん上 was read じょう).
- validate warnings kept: see the YAML header.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. Client keigo (山本 to outsiders, 社に持ち帰って) right; phase 3 stays an idea; the fix dates (Mon 5 / Tue 6 July) accepted as canon. Set `review: ai-checked`.
