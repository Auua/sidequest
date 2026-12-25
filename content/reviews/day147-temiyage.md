# Review: day147-temiyage

prompt: content/REVIEWING.md · input: review/day147-temiyage.md

No Gemini in Build 21: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored (no Tatoeba sentence fitted a デパ地下 sake/sweets counter). Staff 接客敬語 (でございます, いたします, かと存じます, さようでございますか); ハルト casual male in f-m variants only; the player polite to the staff.
- Ruling 8: f-m with ハルト, who buys per `gw_temiyage` (sake → 地酒「川霧」 via decide_br; sweets or unset → decide, whose f-m variant has ハルト choose sweets and both replies set `gw_temiyage: sweets`). Other profiles: alone, their own choice in decide (sets `gw_temiyage` too, so the GW quests can read one flag for "the main gift"). Every profile then buys something small for おばあちゃん (canon day 137 close: 「おばあちゃんに、何か持っていこう」), flag `gw_obaachan_gift` = yokan | yunomi.
- のし: other profiles decline it (a gift for her own family); f-m: 「御挨拶」 (as day 71) as a 外のし because it is handed over in person (hedged: 多い). Day 71–72 canon has no 外のし／内のし yet; this is the first mention (new canon).
- New canon: the 地元の名店 corner also stocks a local 地酒 「川霧」 (四合瓶 ¥2,800, small town 酒蔵, dry), a local crafts shelf (湯のみ ¥1,800, a 窯元 in the city), 最中 from an old 和菓子屋 (keeps ~2 weeks, box of twelve), small 栗羊羹. 父 likes 辛口.
- Targets (all on nodes every profile sees, with identical text in every profile; tested):
  - g-niyotte: sign_sake (町の小さな酒蔵によって、昔ながらの方法で造られています), sign_cup (市内の窯元の職人によって作られています). Shop cards = written style, the note's typical place; staff_rec then says it actively (酒蔵が…造っている), as the note says speech does. Day 17 used the bakery's own sign/clipping; these are new products and makers.
  - g-ga-suki: ask (お客様も、日本酒はお好きですか — question with は, per the note), staff_rec (お父様は、日本酒がお好きなんですね), obaa (おばあちゃんは甘い物が大好きで…お茶の時間も好きだ), obaa_q (どんなものがお好きでしょうか; typed reply 甘い物が好きです). The slip covers the note's 上手 point, and the options use 少しわかります／あまりわかりません.
- Etiquette: calling yourself 上手 can sound like boasting (hedged); ask_again offers the two modest answers.
- Typed obaa_q: probe with the real JMdict, 44 answers: all natural sweet answers (甘い物／お菓子／和菓子／お饅頭／あんこ／羊羹, with 祖母は／おばあちゃんは, kana, fillers) accept; tea answers (お茶／緑茶／お茶を飲むのが好き) branch to obaa_cup; rejected: 甘い物を好きです, 甘い物が嫌いです, お酒／日本酒が好きです, 甘い物が上手です, わかりません, はい.
- Pins: 最中 1721230 (もなか, not さいちゅう; reading もなか), 会計 1198430/4 (payment), のし 1569080, 外のし gloss. Readings: 日本酒 にほんしゅ, 一本 いっぽん, 一箱 ひとはこ, 間 あいだ, 六日 むいか, prices merged.
- Validate warnings kept (header comment): ハルト, 二千八百円／千八百円／十二個入り (merged), 外のし (gloss; pin unused outside f-m), お待ち.
- Assumed from day144-haruto-line (written in parallel): he found nothing at the 駅ビル and they agreed to meet here on Sunday at lunchtime; no clock time given.

## Claude review (2026-12-25)

Read in full in every profile; no changes. `gw_temiyage` is now set for every profile (the main gift brought home); f-m keeps the day-140 value when it is sake. Set `review: ai-checked`.
