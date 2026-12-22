# AI cross-check: day20-gift

prompt: content/REVIEWING.md · input: review/day20-gift.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-22: not run

`npm run ai-review day20-gift` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.068). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-22 (Claude, Opus)
- 読み lines read in the export (both profile sections): 商店街 しょうてんがい, 何軒 なんけん (kuromoji, no override needed), 見て回っ みてまわっ (merged, base 見て回る), 手袋 てぶくろ, 革 かわ, 毛糸 けいと, 6,800円 ろくせんはっぴゃくえん and 3,500円 さんぜんごひゃくえん (merged: kuromoji split 6／,／800), 指先 ゆびさき, お包み おつつみ, お会計 おかいけい, お支払い おしはらい, 年末 ねんまつ, 実家 じっか, 当日 とうじつ, 温かく あたたかく.
- Popup senses (export `(teach)` rows), pinned: 革 1483805 "leather" (the lookup gave 凝り "muscle stiffness"), 対応 1409840 s4 "compatibility (with technology); support (for)", なじむ 1459820 s2 "to come to fit; to suit", 渡す 1444610 s3 "to hand over", 会計 1198430 s4 "settlement (of a bill), payment". The rest show the right first sense (商店街, にぎわう, 探す, 秘密, 見て回る, 決まる, 手袋, おすすめ, 毛糸, 指先, 柔らかい, リボン, 袋, 支払い, 素敵, 当日, 近づく, 年末, 喜ぶ).
- Continuity with docs/canon.md and day19-after: on f-m her Saturday shopping is a secret, ハルト guessed it is his present (quoted verbatim: 俺へのクリスマスプレゼントだろ？), and one day-19 option named 駅前の商店街, where this quest is (away station-shops). Cold spell canon fits gloves and the cold wind outside. 母 version: the present is handed over when the player goes home at the end of the year (return_day), no new family facts beyond 母's cold hands.
- Profiles (ledger ruling: all-profile via variants): base text = 母; `when: { player: female, partner: male }` variants at arrive, window, greet, greet_again, ask_kind (hints), outside. Tests check no ハルト／Haruto／boyfriend reaches m-f, and Vば〜ほど is taught on both. Non-f-m lines are gender-neutral (the player may be male).
- Grammar: Vば〜ほど (new note g-ba-hodo, vault "Vば〜ほど (mita enemman, sita)", validate passes with VAULT_DIR). think is Tatoeba 898202 verbatim (考えれば考えるほどわからなくなる。); clerk_plain, leather_note (使えば使うほど) and outside (近づけば近づくほど) model it; the typed target is 暖かければ暖かいほどいいです. Note examples Tatoeba 898202, 139697, 83626 (verbatim). Review: 〜と書いてあります／〜という意味です (g-to-kaite-aru) at tag, the typed ask_tag and tag_answer; 〜んですが openers in greet.
- Branches (R15): ask_kind — a plain wish (暖かいのがいいです, 暖かい手袋はありますか, 暖かいほどいいです…) is correct Japanese and branches to clerk_plain, which models the target, then rejoins. wrap — declining wrapping (結構です, 袋だけで大丈夫です, 自分で包みます…) branches to no_wrap. ask_tag accepts shorter natural questions (スマホ対応って何ですか) on the main path. A bare はい at ask_kind and wrap is in no list (tested); 大丈夫です at wrap is ambiguous and in neither list.
- Typed answers probed with the real JMdict (130 probes on every profile, /tmp/sidequest-day20-gift, not committed): all as intended after fixes. Misses found and added: あったかければあったかいほど／あったかいのが (colloquial reading not crossed by the engine), そうですね、 opener, 〜いいんですけど, 〜と思うんですが, 暖かいのがほしい, 暖かいものがいい, 暖かいやつがいい, 〜を探しているんですが, って書いてあります, なんですか (kana なん), 〜でしょうか, お願いいたします, カード使えますか, カードで大丈夫ですか, カード（で）一括で, 交通系IC, QRコード.
- Etiquette: answering a clerk in blunt casual speech; hedged (多いです, ことがあります, 気にしない店員さんも多いです); the slip option's en is a plain translation. greet_again offers only the two polite replies.
- Length: 22 nodes (≤30); 24 teach words in the quest, about 19–20 on any one path (profile variants and the leather／wool and wrap branches split them).
