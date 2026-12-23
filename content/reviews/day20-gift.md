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

### Language review (Claude Opus), fix round 1, 2026-12-22 (task-16-review.md)
- Important 1: applied. The 〜んですが options in greet and greet_again now name the gloves (母へのプレゼントに、手袋を探しているんですが…… / f-m 彼へのクリスマスプレゼントに、手袋を…), so the clerk's どんな手袋 follows.
- Important 2: applied. wrap accepts bare はい／ええ／はい、ぜひ (controller ruling: wrap drills no target), the ラッピング family, お願いしてもいいですか／包んでもらってもいいですか／包んでいただけますでしょうか and そうですね、 in front; no_wrap gains いいえ／いえ、大丈夫です (bare 大丈夫です／いいです stay in neither list), 袋だけで／袋だけお願いします／袋に入れてください, このままで, 包装は大丈夫です, ラッピングは大丈夫です／結構です. Header comment and tests changed to match.
- Important 3: applied. ask_tag is now one grid: lead (ここに, タグに… with and without は) × と／って × 書いてありますが／けど／あるんですが／けど／ありましたが／けど (and とありますが) × 8 questions incl. でしょうか and どういう意味なんですか; the というのは／って／とは／は group uses the same 8; the guess group gains 〜使えるんですか. Also これはどういう意味ですか and trailing-off 〜と書いてありましたが. Casual スマホ対応って何／なに stays rejected (polite to the clerk, as greet teaches; tested).
- Important 4: applied. Target grid: openers (incl. recipient openers in an accept variant: 彼は… on f-m, 母は… elsewhere) × 暖かければ暖かいほど + 16 endings, plus bare 暖かければ暖かいほど. Plain branch grid: openers × 暖かいの／もの／物／手袋 × 15 endings (incl. にします, がいいかな, がいいですかね, が欲しいんですが, を探しているんですけど); reasons after (暖かいのがいいです、手が冷たいので); 暖かければ暖かいほうがいい (mixed form) goes to the plain branch. Minor 8 taken: the question forms (〜はありますか, 〜ありますか, 〜があれば) go to a new clerk_have line (はい、ございますよ。手袋は、暖かければ暖かいほどいいですよね。), which also models the target.
- Important 5: applied. にします and で大丈夫ですか in the method grid; QRコード／カード一括 consistent; クレジット, 一括で, 一回払いで; Suica／ペイペイ／PayPay added (they match: probe).
- Minors: 6 applied (leather lined with ウール; the grey pair is 毛糸の手袋; hints, pick hint and canon match). 7 applied (って送ってきたけど). 8 applied (clerk_have). 9 applied (あの、 dropped). 10 applied (袋にお入れしますね). 11: no note models お会計はこちらになります. 12: なじむ kept (count is within ~20 per path).
- Engine 4f82fe9 (何 なに／なん, 暖かい／温かい あったか): the hand-listed あったかい and なんですか forms are removed; probes confirm they still match.
- Outline line 52's stale coat note fixed (the coat is bought on day 14 on the clothes path).
- Probes (real JMdict, all four profiles): the reviewer's set 139/139 on f-m and 138/139 on f-f／m-f／m-m after re-labelling the deliberate changes (question forms → clerk_have; 暖かければ暖かいほうがいい → clerk_plain; casual スマホ対応って何／なに → miss). The one miss off f-m is 彼は手が冷たいので… (the gift is for 母 there: intended). My own set 156/156 on every profile, plus recipient-opener probes per profile.
