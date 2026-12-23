# AI cross-check: day18-birthday

prompt: content/REVIEWING.md · input: review/day18-birthday.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day18-birthday` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.06). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus)
- 読み lines read; fixes before commit: 年を取る read ねん → pinned とし, which made すてきな一年 read いちとし → 一年 pinned いちねん; 寒さ merged (さむさ) so the teach word is one token; 寄せ書き, 寒がり, 一言 (ひとこと, not いちげん), 花束, 今朝 pinned; 3度 merged (さんど) and its "not in dictionary" warning kept (digits stay as written, as in the news).
- Popup senses (export `(teach)` rows): ぴったり "perfectly (suited)" (1010900 s4, not "tightly"), 年 "age" (1468060 s2), 気持ち "thought; consideration" (1591430 s3, その気持ちだけで), お返し "return gift; return favour" (1002640 s1, not "change"). The other cards show the sense the scene means.
- Continuity with docs/canon.md and news day18: Thu 17 Dec, lunch; another 寒波, マイナス3度 this morning (news). 中村さん: female, same team, a little older (the card slip is about her age); 部長 gave her flowers in the morning; 鈴木さん (first year) was at a training session, so he didn't know. The card is handed over before he comes back, so the reply to him offers no "write on the card".
- Register: 田中先輩 casual-polite to the player (〜の, 〜ね); 中村さん polite to the team, casual 気にしないで to her junior; 鈴木さん polite (僕); the player polite to 鈴木さん, casual answers accepted.
- Grammar: N（人）にあげる／もらう in nakamura_flowers (部長にもお花をもらった), flowers_ok, side_nakamura, gift_ok, gift_side and her typed answers; N（行事）に in tanaka_secret (誕生日プレゼントに), nakamura_flowers (誕生日に), gift_ok／gift_side and nakamura_okaeshi (お返しに). New notes g-ageru-morau (vault "N (人) に あげます・もらいます") and g-gyouji-ni (vault "N（tilaisuus）に (お祝いに, lahjan tarkoitus)"), both checked against the vault by validate; Tatoeba examples 152770, 156006, 100965, 155146, 87954, 226670. 普通形と思う as review in tanaka_omou.
- Branches (R15): "it's her birthday" without saying who gave the flowers is a fair answer to どうしたんですか: it branches to flowers_side／side_nakamura, where 中村さん says 部長にもらったんです. A bare noun answer to 何をあげたんですか (マフラーです) branches to gift_side, where 田中先輩 says the whole sentence with 誕生日プレゼントに. 部長がくれたんです／くださったんです are accepted: many speakers use くれる for a gift to a teammate (in-group); not taught. Rejected (tested): bare はい, 部長にあげました (wrong direction), マフラーをもらいました (wrong direction).
- Typed answers probed with the real JMdict (59 probes, /tmp, not committed): all as intended; ケーキとマフラーです／寄せ書きとマフラーです added to the branch afterwards.
- Etiquette: the slip また一つ年を取りましたね！ names the social point (joking about age in a workplace card may feel rude to some, even kindly meant), is hedged (かもしれません, 多いようです), and its en is a plain translation. card_again offers only the two good lines.
- Length: 26 nodes (≤30); 21 teach words in the quest, 19–20 on any one path (年 only after the slip, ぴったり only on gift_ok).

### Post-review edits, 2026-12-19 (Opus language review, task-12-review.md)
- Important 1 applied: both inputs were rebuilt as generated grids.
  - ask_flowers, receiver's side: (中村さんが／今朝／お誕生日に／〜だから、 and other reasons, お誕生日 included) × 部長に／から × （お花を） × もらった／いただいた, including hearsay (そうです／みたいです／んですって).
  - ask_flowers, giver's side: 部長が（今朝）（中村さんに）（お花を） × あげた／くれた／くださった／プレゼントした／持ってきた; 部長が（中村さんの）お誕生日に….
  - ask_flowers, 花を grids: split by direction, so that 中村さんは部長に花をあげました stays rejected.
  - ask_flowers, noun endings: 部長にもらったお花です, 部長からのお祝いです, 部長から中村さんへの（お）誕生日プレゼントです.
  - ask_flowers branch: お誕生日 forms, 〜だからです, （お）誕生日のお花です, 誕生日プレゼントなんです.
  - ask_gift: the prefix (私たちは／チームで／お誕生日／として…) × item (暖かいマフラー, マフラーと（寄せ書きの）カード, マフラーとケーキ…) × verb (あげた／買った／プレゼントした／贈った／渡した).
  - ask_gift, extra forms: decision forms (マフラーにしました／選びました); what 田中先輩 did (田中先輩がマフラーを買ってくれました); マフラーをあげて、カードも渡しました.
  - ask_gift branch: チームから／私たちから, 暖かいマフラーです, マフラーなんです.
  - Odd pairs were dropped (誕生日に × 部長からの誕生日プレゼントです). さしあげました stays as a single plain answer. Largest node: ask_flowers, ~5,000 answers.
- Important 2: 一人 ひとり, 何本 なんぼん (a merged key, so it warns "not in dictionary"; the reading was checked), 間 あいだ (長い間; 時間 stays one token). お花 is pinned to 2863474 s2 "flower" (s1 is ikebana; checked in data/raw).
- Important 3: the ask_flowers note now states the marking for both verbs. Important 4: flowers_side now reads えっ、今日、中村さんの誕生日なんですか！ じゃあ、あのお花は、だれから……？
- Minors applied:
  - 5: write_card now says ほとんどの人が書いている／部長と鈴木さんはまだみたいだ.
  - 6: 田中先輩 adds {player}さんの分も入れておいたから、あとで五百円お願いね.
  - 7: flowers_ok uses いただいた; the hint leads with 部長からいただいたんです; the nakamura_flowers note adds 目上の人からは「いただく」.
  - 8: g-ageru-morau adds くださる／いただく and hedges さしあげる (お渡しします).
  - 9: card_again says 別の言葉にしよう.
  - 10: nakamura_scarf says 今週は寒いから; gift_ok says こんなに寒い時に; close drops さっそく for 待ちきれないように.
  - 11: in cake, 鈴木さん says お誕生日おめでとうございます.
  - 12: close uses 温かい.
  - 13: the header comment says mandarins.
- Re-checked:
  - probes: the reviewer's /tmp/sq-rev12 set 109/109, and my set 75/75 (rejects included);
  - validate: 0 errors;
  - quest test: 30/30;
  - npm test: 2477 passed.
