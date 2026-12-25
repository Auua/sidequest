# Review: day164-river-cleanup

prompt: content/REVIEWING.md · input: review/day164-river-cleanup.md

No Gemini in Build 24: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station slot `away: riverside`, 朝 七時 (ruling 4; C). The 町内会's river clean-up (news 164) before work: 佐藤さん, 山口さん, 中島さん and 蓮くん, the 町内会長 (literal label, an older man), about twenty people. 26 nodes, 22 teach words. One variant (ren_find: お姉ちゃん／お兄ちゃん), on a node with no target.
- Targets (every profile, no variants):
  - g-te-wa-ikenai-kara: kaichou (ガラスや缶で手を切ってはいけないから、必ず軍手を: the ruling's example, adapted), naka_river (川に落ちてはいけないから、水のそばには行かないでね: a mother to a five-year-old), kaichou_glass (袋が破れるといけないから、新聞紙に包んでから: the といけないから half of the note).
  - g-sei-de: kaichou_bbq (連休にバーベキューをする人が多かったせいで、ゴミが多い), sato_wind (風のせいで、すぐ川に入ってしまう).
  - g-ta-bakari: yamaguchi (昨日、百円ショップで買ったばかり: the new gloves, white for the last time), sign (先月立てたばかりなのに: the ruling's ばかりなのに), naka_boots (長靴を買ってもらったばかりだから).
- Etiquette: c_leave option 3 (leaving the tools by the bags and slipping off) → leave_slip (佐藤さん: the 会長 counts heads by the river) → c_leave_again (two exits). Distinct from day 157's path-photo slip on the same bank.
- No typed node (C only).
- New canon chosen: 七時〜八時 on the 中央公園 side, notice on グリーンハイツ's board; about twenty people; bags white 燃えるゴミ / blue 缶・びん / yellow ペットボトル; the clean-up is twice a year (佐藤さん); GW barbecue rubbish; a 「ゴミを捨てないでください」 sign put up last month; broken glass wrapped in newspaper; 蓮くん's new 長靴 and an old umbrella; 十五袋 in thirty minutes; she left at 七時半, rode off at 七時四十五分.
- Pins: 缶 1214540, 拾う 1332570, 種類 1328890, 破れる 1471210 (やぶれる; the default lookup gave 破れる われる). Readings: 間 あいだ (草の間), 七時 しちじ, 中央公園 merged.
- validate warnings kept: 中央公園, 二十人, 七時半, 十五袋 (merged names, numbers and times), せる (させて split).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile it compiles for; 高橋さん's Kansai is right; checked against canon (田中先輩 at the 横浜支社 from 1 April, the waiting-list rules from days 158 and 162, 藤井さん's day 163 slides) and news 164–165 (wind-blown rubbish, rain late on the 13th); compatible with day166-izakaya. No changes. Set `review: ai-checked`.
