# Review: day35-back

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 5; the controller adds the language review.

- Sources: all lines authored. Grammar-note examples: g-sou-desune tatoeba:10906687, 213835; g-te-kimasu tatoeba:157864, 2580959, 3893070.
- Scene: Sun 3 Jan, 夕方, town slot at home (she walks from the station into her home door). The 新幹線 back is the one opening line (crowded, but her reserved seat). 佐藤さん in the corridor: おかえりなさい／あけましておめでとうございます (typed greeting back; day 28's slip pays off), ご実家は、どうでした？ (typed target Vてきました; a correct plain reply such as 楽しかったです／ゆっくりできました branches to how_plain, where 佐藤さん says ゆっくりしてきたんですね), parcels (sato_keeps_parcels true → a 宅配便 came on the 30th: her new 手帳, ordered at the year end; false/unset → nothing happened while she was away), 母's お饅頭 (つまらないものですが or ほんの気持ちですが, both fine; the hint notes modern usage), 母がよろしくと言っていました (お母さん is the uchi/soto slip), お母様にも、よろしくお伝えください, お正月休みはあっという間ですね → typed そうですね, then the flat (cold; heating on; the おせち into the fridge), a message to 母 (f-m: also ハルト, as promised on day 27) and the Month 1 closing line.
- Choices: 手帳 as the parcel (invented, harmless; ordered at the year end). The parcel day 三十日 is new canon.
- Known engine effect: the engine strips a final ね, so そうです (without ね) also matches sato_fast. Not fixable per quest; そうですか is rejected (tested).
- Pins: 預かる 1544970 s1, 届く 1457200 s2, 渡す 1444610 s3, 饅頭 1574480, よろしく 2835139; ご丁寧に is an authored gloss (merged reading ごていねいに). Readings merged: あけましておめでとうございます, おかえりなさい, あっという間, 一か月, 宅配便, お母様, 三十日.
- Probe (real JMdict, /tmp/sidequest-day35-back, f-m and m-m): 70/70 as intended after one round (added そうですねえ and a ほんとに／本当に prefix). Rejected on purpose: あけおめ, ただいま, はい, 良いお年を, こんにちは (greet); はい, 寒かったです, 大丈夫です, 行ってきます, ただいま (how_was); はい, そうですか, いいえ, 長かったです, わかりました (sato_fast).
- validate warnings kept: 座れる, 楽しめる, おかけ／せる (potentials and お手数をおかけしました; JMdict lists the base verbs), ハルト (a name).
- Length: 25 nodes; 25 teach words in the quest, 22 on the parcel path.

## Claude review (2026-12-23)

Read in full. No changes. Checked: work restarts Mon 4 Jan (Month 2 outline); uchi/soto slips (お母さん to 佐藤さん; お世話になりました to her own family) go to retry nodes; 父 keeps his stiff polite speech. Open: the f-m 母 tease names a phone call on 元日 night; confirm against day33-akeome when it merges. Set `review: ai-checked`.
