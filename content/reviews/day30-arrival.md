# Review: day30-arrival

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 5; the controller adds the language review.

- Sources: greet is tatoeba:9997290 (おかえり。); grammar-note examples are Tatoeba (ids in the note). The rest is authored.
- Facts: rulings 1–2. return_day 28: open_28 tells the late arrival (十時四十分, home nearly midnight, おばあちゃん asleep) and the scene is the morning of the 29th (she meets おばあちゃん in the kitchen); the slot itself is 夕方 (see concerns in the agent report). Other paths: dad_pickup true → 父 and 母 at the 改札, 父's car; false／unset → the local 路線バス; home about 三時半. gift_item (non-f-m): 黒い革 or 灰色の毛糸 (スマホも使える) gloves for 母; unset → leather; f-m variant: tea in the new こたつ (no gloves). homecoming_dinner: nikujaga (約束の肉じゃが, compare whose is better) | nabe; unset → nabe.
- New canon: she comes home twice a year (お盆 and お正月); the last ただいま was at お盆; おばあちゃん cooked for a family of eight when young; the お土産 is sweets bought at the station; the こたつ is new this year (f-m line).
- Grammar: g-kikan-ni-kaisuu (new, vault "Maara に Maara (toistuvuus)") on tadaima (年に二回) and the typed 週に〜回. Review: g-uchi-soto-family (gloves line: お母さんにはこれ; the omiyage etiquette), g-ni-noru-wo-oriru (改札を出る, バスに乗る).
- Etiquette (uchi/soto): つまらないものですが to your own family sounds like a guest (hedged; some joke with it); omiyage_again offers the two casual options.
- Typed: greet takes ただいま (with おばあちゃん／ばあちゃん, 帰ってきたよ, ただいま帰りました／戻りました); a bare 久しぶり is out. oba_q takes 週に／一週間に／週 + 一–七回 (and 二、三回) + ぐらい／くらい (+作っている), 毎日, 時々, 週末だけ; "hardly ever" (あまり／あんまり／作っていない／コンビニが多い) branches to oba_worry.
- Probe (real JMdict, /tmp/sidequest-day30-arrival, f-m and m-m): 83/83 after one widening round.
- validate warnings kept (header comment): merged times, LINE in a hint, potential forms, お受け取り.
- Length: 25 nodes; 22 teach words across paths (about 17 on one path).

## Claude review (2026-12-23)

- `arrive_bus` (dad_pickup false/unset): she said on day 16 「タクシーで帰るよ」, so she LINEs 母 from the station and takes a taxi (plan ruling 2 said bus; the player's choice wins). Canon and test follow.
- `dinner_nikujaga`: 「あなたのと、お母さんのと、どっちがおいしいか」 (it was unclear what 母's was compared with).
- Known: with return_day 28 the opening is the morning of the 29th but the HUD says 夕方 (slot time); left as is.
Set `review: ai-checked`.
