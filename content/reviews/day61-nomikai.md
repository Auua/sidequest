# Review: day61-nomikai

prompt: content/REVIEWING.md · input: review/day61-nomikai.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- All lines are authored. Models: day41-friends (まるや, ordering drinks) and day19-bonenkai (work drinks, she isn't strong with alcohol). The ご注文は note's examples are Tatoeba (217064, 12556411).
- Targets: ご注文は in staff_ask (お飲み物のご注文は、お決まりですか？), food (お料理のご注文は、いかがなさいますか？) and staff_confirm (ご注文は、以上でよろしいでしょうか？); the player answers the staff typed in drink. ようです review: suzuki_yukino (雪野温泉、楽しかったようですね: his guess from how she looked on Monday).
- drink: every drink on the menu document is orderable; a soft drink → drink_soft, an alcoholic one (or 私も同じもので = 生, like the other two) branches to drink_alcohol (flag nomikai_drink). なんでもいいです／おまかせします／お水 are in no list (order nothing on the menu).
- Ruling 1: f-m 田中先輩 teases (誰と行ったのか、まだ教えてもらってない) and she dodges (あ、ごまかした… そのうち教えてね); other profiles: she went alone (一人で温泉にスキーなんて). Both deflect options work for every profile. No ハルト anywhere.
- 田中先輩 calls him 鈴木さん (as in every earlier quest); he calls her 田中さん; the player is polite to both.
- 鈴木さん's growth: the first fix he handled alone passed review first time this week (ruling 4's "first solo review"; worded generally so day59-kohai-thanks can fix the details), December's deleted 手順書 page (day 17), more work in February.
- Paying: 九千円 in all; 田中先輩 puts in more (四千円), she and 鈴木さん 二千五百円 each; offering an even split (三千円ずつ) goes through tanaka_insist (割り勘なんて言わないの), same amounts.
- Etiquette: drinking before the 乾杯 at work drinks (hedged); drinks_again offers the two good options.
- Pins/readings: 生 s7 (draught beer, as day 41), 通る s8 "to pass (a test); to be approved", 以上 s5 "that's all", おかげ s2, ごまかす s3 "to dodge" (f-m variant only: the f-f／m-f／m-m "matches no word" warning is expected), 真っ青 s2 "white as a sheet", 会計 s2 "bill", ずつ 2006560; 行った いった (base 行く; read おこなった), 一人／二人 ひとり／ふたり.
- 29 nodes, 23 words (f-f／m-f／m-m 22: no ごまかす). Probes 57/57 in /tmp/sidequest-day61-nomikai.

## Claude review (2026-12-24)

- `suzuki_review`: 修正 → コード, to match day59-kohai-thanks (his first solo code passed review first time).
Set `review: ai-checked`.
