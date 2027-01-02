# AI cross-check: day21-osoji-plan

prompt: content/REVIEWING.md · input: review/day21-osoji-plan.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-22: not run

`npm run ai-review day21-osoji-plan` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.062). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-22 (Claude, Opus)
- 読み lines read in the export: 大掃除 おおそうじ, 二十六日 にじゅうろくにち, 三百キロ さんびゃくきろ (kuromoji gave さんひゃく; 三百 pinned), 油汚れ あぶらよごれ, ゴム手袋 ごむてぶくろ, 換気扇 かんきせん, 台所用 だいどころよう, お風呂場 おふろば, 押し入れ おしいれ, 雑巾 ぞうきん (written in kanji: kana ぞうきん did not tokenize as one word), 落ち葉 おちば, 三階 さんがい, 下の階 したのかい, 一気に いっきに, 洗濯物 せんたくもの (was せんたくぶつ; pinned), 穴が開いている／穴の開いた あいて／あいた (was ひらい; 開い pinned to 開く あく), ゴミ袋 ごみぶくろ (merged), 三枚 さんまい, 四十五リットル よんじゅうごりっとる, 一週間分 いっしゅうかんぶん (was いちしゅうかん; 一週間 pinned).
- Popup senses (export `(teach)` rows), pinned: 大掃除 1414390, ほこり 1565750 (埃, not 誇り), 迎える s4 "to reach (a time); to enter (a new phase)", 荒れる s3 "to become rough (of skin)", べたべた "sticky", 流し "sink", 穴 1254480, 要る 1546640, ほうき 1566500 (箒, not 放棄), ブラシ 1611450. The rest show the right first sense.
- Facts: Sun 20 Dec; 来週の土曜日 = 26日 (the outline's day27-osoji, home 昼). She goes home at the end of the year (return_day 28–31, not read; Saturday 26 is before all of them). The balcony water pipe still has the towel from day 18 (水道管, as in day18-toast-practice). 山口さん lives on the floor below (day 3; "downstairs", not said to be directly below). 重曹 for grease and rubber gloves for detergent in winter are standard 大掃除 tips; the article is authored. Hosing an upper-floor balcony is a common apartment-manners point (water and dirt onto the balcony below, washing hung out there; some buildings forbid it), hedged (ことがあります／建物もある).
- Grammar: new target g-hitsuyou-iru (vault "Nが必要だ (tarvitaan jotain)", status new; coverage-map row 52/88): article (ゴム手袋が必要です), kitchen_ok (重曹が要る), bath (これも要る), bags (もっと要る), kitchen_gloves, and her typed answers. Review: g-te-aru (置いてある, 入れてあった, しまってある, 巻いてある), contrasted with intransitive 穴が開いている in gloves; g-nakute-mo-ii (balcony_ok); g-te-oku (finish).
- Branches (R15): kitchen_q — ゴム手袋 (in the article, but for detergent) → kitchen_gloves; 洗剤 (already under the sink) → kitchen_soap; both rejoin at kitchen_ok. gloves_q — "still usable／not needed" → gloves_skip, where the article's 冬は手が荒れやすい changes her mind, then rejoins. bags_q — the scene does not pin a number, so every realistic count (5–100 枚, packs, 一袋／一パック, たくさん) goes on to bags_ok, whose line fits any count. Bare 要る at kitchen_q and bare 十 at bags_q are rejected (tested).
- Typed answers probed with the real JMdict (90 probes, f-m and m-f, /tmp/sidequest-day21-osoji-plan, not committed): 90/90 as intended after two fix rounds. Engine findings: なきゃ／なくちゃ are not expanded to なければ／なくては, so 買わなきゃ／買わなくちゃ are listed; typed digits (20枚) only match answers written with digits, so the digit forms sit next to the kanji ones; って書いてあった is listed beside と書いてあった. Added from misses: 新しいの買おう／新しいの要る (no particle), 新しいのがほしい, まだ使えるから大丈夫, 買わなくていい, 重曹かな／重曹じゃない／重曹だったと思う, 10枚入りを一つ, 二十枚入りを買おう.
- validate warnings kept: "四十五リットル" (merged reading; not a JMdict headword) and the bare digits 5–100 in bags_q answers. None is a teach word.
- Length: 26 nodes (≤30); 23 teach words, 22 on the main path (迷惑 only at wash_again).

### Language review round 1 (Claude, Opus; task-19-review.md), decided 2026-12-22
- I-1 applied: room note 細かい砂のような (土 read ど), 紙 pinned かみ (bags_q note), finish note 店で買って (行って read おこなって), balcony hints.ja 水道管に (was 水の管). Hint ruby dumped and checked.
- I-2 applied: bags_q is a grid of counts 四枚–二十枚 and 二十五／三十／三十五／四十／五十／六十／七十／八十／百枚, bare and with あと／ゴミ袋は／ゴミ袋が, × endings incl. 要るかな／ぐらい要るかな, ぐらい必要です, ぐらい要ると思う, ぐらいあればいい, ぐらいで足りる, ほど; plus packs, たくさん, もっと要る. Digit duplicates removed (engine a81aeb8 matches typed digits to kanji counts).
- I-3 applied: 買い替える／買い替えよう／…, 新しいのにする／しよう／替える／取り替える, 買わないといけない, ほしいな; gloves_skip adds これでいい, 直す／直そう／直して使う, テープで直そう. Hand-listed なきゃ／なくちゃ removed (engine expands them).
- I-4 applied: だっけ／だったっけ, 確か重曹, が要るんだ／が必要なんだ, bare って forms, みたい／らしい, を買う／を買わないといけない (purchase cores now only after 重曹, M-8), polite と思います, がないとだめ.
- M-1 applied (g-hitsuyou-iru: 必要なもの; 必要 scoped as a little more formal than 要る, also spoken; 必要ない set apart). M-2 今度の土曜日 (test updated). M-3 少ししか残っていない. M-4 plan hint 順番に; canon "in this order". M-5 etiquette: 規則で…いけない建物, plus 排水口がつまる. M-6 重曹じゃない dropped, 重曹じゃないかな added. M-7 ごみを三百キロも. M-8 trimmed (新しいのは必要, 記事によると…を買う, pack oddities). M-9 この二つは. M-10 dropped the second sentence of wash hints.ja.
- Probes: the reviewer's 148 (/tmp/sidequest-day21-osoji-plan-review) give 147 as intended plus 重曹じゃない, now a deliberate miss (M-6); my 107 (/tmp/sidequest-day21-osoji-plan) all as intended; f-m and m-f identical.
