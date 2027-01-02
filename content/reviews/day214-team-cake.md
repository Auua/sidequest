# Review: day214-team-cake

prompt: content/REVIEWING.md · input: review/day214-team-cake.md

No Gemini in Build 31: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 夕方 五時〜, Thu 1 July (ruling 5; C T). 24 nodes, 18 teach words; no variants (the player casual to 中村さん and 藤井さん, gender-neutral endings).
- 中村さん's cakes come from the 駅前のパン屋's glass case (canon 172: ショートケーキ, チーズケーキ, レモンのタルト), two of each for six. The new plate (the plan leaves the wording to me): 「開発部　開発チーム　藤井　葵」, from 総務, the same kind as everyone's; her old one was the paper 「藤井　葵」 (day 121). 中村さん made 高橋さん's plate in day 121, so she is the one who brings it.
- Typed (ask_cake): 中村さん asks the player, as 指導係, which cake 藤井さん likes. accept: the strawberry shortcake (canon 172: she chose it), as a bare name or with a short ending (だと思う／かな／じゃない／でしょう／が好き／がいいと思う, polite forms too), with 藤井さんは／たぶん／確か in front, or "she chose it last time" (選んでいた). branches: the other two cakes (a fair guess; 中村さん: she chooses) and "don't know / ask her" (本人に聞いてみよう etc.). Every path rejoins; 藤井さん takes the shortcake.
- Probe (real JMdict, f-m and m-m, script in the worktree's scratch folder, not committed): 54/54 as expected. Accepted: ショートケーキ, 苺／イチゴのショートケーキ, ショートケーキだと思うよ, たぶんショートケーキ, 多分ショートケーキだと思う, 藤井さんは、ショートケーキが好きだと思う, いちごのじゃないかな, いちごが好きだと思う, 確か、ショートケーキだと思う, えっと、ショートケーキ, この前は、ショートケーキを選んでた, ショートケーキでしょう, ショートケーキじゃない？, ショートケーキがいいと思う. Other-cake branch: チーズケーキ, チーズケーキじゃない？, たぶんタルト, レモンのタルトが好きだと思う. Ask branch: 分からない／わからない／わかんない, 覚えてない, 本人に聞いてみよう, 藤井さんに選んでもらおう, 本人に聞いたほうがいいよ. Rejected: ケーキ, チョコレートケーキ, モンブラン, はい, いちご大福, 全部, いちごのタルト, ショートケーキとチーズケーキ, ショートケーキが嫌い.
- Slip: reaching for a cheesecake before the 主役 → 高橋さん (今日の主役は、あっちですよ) → c_box_again. Etiquette hedged: let the person being celebrated choose first.
- Targets (all-profile nodes, no variants):
  - g-jidoushi-te-iru: nakamura_box (小さいケーキが六つ並んでいる), fujii_plate (あれ……名札が、変わっています: the plan's 名札が変わっている), close (新しい名札が、きちんと立っている). New vs day14/141/180 and this morning's roster.
  - g-kureru (plan: also): nakamura_plate (総務の人が、さっき届けてくれたの), fujii_cake (中村さんが、買ってきてくれたんですか).
  - g-naru (plan: also): suzuki_plate (名札がみんなと同じになった時、急に、大人になった気がしました), fujii_happy (急に、うれしくなりました: the plan's うれしくなる), close (窓の外が、少し暗くなってきた).
- New canon (small): 鈴木さん's plate changed the same way last year (his own 本配属, not otherwise in canon); 部長 pays for the cakes.
- Pins (checked against JMdict): いちご 1571460 (苺, not 一期/一語; also lets 苺 match in typed answers), ショートケーキ 1062340, タルト 2071840/1, 主役 1326290/2, 総務 1401770, 並ぶ 1508380/1, 書類 1344200, 領収書 1554760, 給湯室 2657750 (merged with readings:), 人事 1367870/2; 本配属, 指導係 authored glosses. Readings: 五時二十分 ごじにじゅっぷん.
- Sources: authored; Tatoeba searched (ショートケーキ, 名札, 主役): nothing fits the scene verbatim.
- validate warnings kept: 四時半 (merged reading), 指導係 (gloss pin).

## Claude review (2026-12-27)

Read in full. No changes. New canon accepted: 鈴木さん's plate changed after his own 本配属 last year; the plate comes from 総務. Set `review: ai-checked`.
