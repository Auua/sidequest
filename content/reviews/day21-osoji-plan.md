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
