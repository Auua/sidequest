# Review: day216-kakigori

prompt: content/REVIEWING.md · input: review/day216-kakigori.md

No Gemini in Build 31: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station away slot `station-shops`, 夕方 五時, Sat 3 July (ruling 7; C T). 23 nodes, 34 teach words. A かき氷 stand opens today in front of an unnamed 和菓子屋 in the 商店街, with a 縁台. Menu (chosen): いちご・メロン・レモン 各三百五十円, 宇治金時（抹茶と小豆）四百五十円, 大盛り ＋百円, 練乳がけ ＋五十円. The girl from the morning's 読み聞かせ (she came by bus with her grandmother) is there with her grandmother.
- Bring-back targets (nodes with no variant): **g-ga-suki** girl_suki (わたし、いちごが好き — the plan's いちごが好き), granny_suki (この子、いちごが大好きで); **g-he-de-to** granny_he (この子と、バスで駅前へ出てきた); extra **g-futsuukei** girl_kiin (キーンってした？ わたしも！).
- Typed q_order: every flavour on the board is right; いちご → accept, メロン／レモン／宇治金時 (also 抹茶) → branches, each to its own short reply (r_*), then n_shave. Each flavour: bare forms and grids of flavour (with の大盛り／の練乳がけ／大盛り…) × order endings (をください, を一つ, でお願いします, にします, がいいです…), plus を大盛りで／、練乳がけで forms. Size and 練乳 are not tracked and the price is not repeated (お金を払うと). Probe (real dictionary): 95 answers, 0 mismatches (イチゴをください, めろんください, うじきんときをください, 抹茶を大盛りでお願いします, えっと、いちごで accepted to the right flavour; はい, 三百五十円, ブルーハワイ, 大盛り, 練乳, いちごとメロン, かき氷をください rejected). Not listed: いちご味 + size forms (いちご味の大盛り) as unnatural.
- Slip: c_eat option 3 (walking off along the 商店街 eating it) → staff_slip (食べ歩き, ご遠慮いただいてる; drips make the street sticky) → c_eat_again.
- Pins: 宇治金時 (gloss), 縁台 1177640, 練乳 1559180, 大盛り 1414280, ばかり 1010240/1, 一口 1162370/1, とける 1546070/1 (melt, not "be solved"), キーン 2856962/2, おそろい 2084310/2, 炊く 1596830/2, 響く 1238610/2, 食べ歩き 1839570/2.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. Menu prices consistent; the 食べ歩き rule fits the 商店街. Set `review: ai-checked`.
