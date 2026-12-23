# Review: day60-gift-mama

prompt: content/REVIEWING.md · input: review/day60-gift-mama.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-24. All quest lines `source: authored`; the new grammar notes' examples are Tatoeba sentences (g-ja-arimasen: 1193931, 3496722, 74415; g-gimonshi-ka: 95605, 86058, 201122). Readings read line by line in the export; popup senses checked in the `(teach)` rows.

- Scene: Thu 28 Jan, 六時半, a small 雑貨屋 in 駅前の商店街 (away `station-shops`, all profiles; C T; story ruling 5). **Place note:** the plan says 駅ビル, but `station-shops` is named 駅前の商店街 in places.yaml (the HUD shows that), so the shop is in the 商店街.
- The present: a thin wool scarf with a plum-blossom pattern (梅の柄), usable into early spring; large in pale pink or small in navy (flag `mama_gift_color` = pink | navy). 母 is always saying it's cold in winter, or likes seasonal flowers (not tracked). She still wears a scarf 母 gave her as a child (new, harmless canon). Price tag off. Sent by the shop's 宅配便 to the 実家, **delivery Tue 2 Feb, 午前中**; scarf 三千八百円 + delivery 千百円 = 四千九百円. Kept secret from 母 until the 2nd (ruling 5; day 62's call).
- Grammar: new g-ja-arimasen — clerk_not (これはハンカチじゃありません), addr_plain (ご住所ではありませんね); typed in addr (いいえ、私の住所じゃありません。実家です). New g-gimonshi-ka — arrive (何が欲しいか), clerk_ask (どんなものがお好きか), when_plain (いつ届くか), close (何て言うか); typed in when_q (いつ届くか分かりますか). Review: g-de-ga-arimasu (clerk_suggest: 土曜日から、中央公園で梅まつりがあります — ruling 7, the f-m point for all profiles the same day), g-to-ii-tara-ii (wish: 喜んでくれるといいな), g-ageru-morau (wish: 母にもらったマフラー, 母にあげる番; にあげる in clerk_hi's accepts and hint).
- News facts used: the 梅まつり in 中央公園 opens this Saturday (matches the merged day-60 news); a festival poster in the 商店街 at the end.
- Etiquette slip (tag): leaving the price tag on a present → tag_again (the clerk explains; two good options). Hedged.
- Branches (R15): clerk_hi — 見ているだけです → just_looking (she asks after all); addr — a plain いいえ、実家です → addr_plain (the clerk says ではありません); when_q — a plain いつ届きますか／火曜日までに届きますか → when_plain (the clerk echoes いつ届くか).
- date_q pins the birthday (the scene says so twice): 二月二日／二日／火曜日 (with 午前中, 誕生日の); other dates rejected.
- Pins: 柄 1508300 s1 (がら, pattern), 巻く 1211200 s1, 承る s2 (to receive an order), 内緒 s1, 梅まつり authored gloss. Readings: 二日 ふつか (also "about two days" in when_ans, correct), merged 商店街／時間帯 (kuromoji split them), 雑貨屋, 宅配便, 依頼主, 届け先, 紺, 春先.
- The document's blank date 「　月　　日」 reads つき／にち in the export; harmless for a form label, but the controller may prefer 「（　）月（　）日」.
- validate warnings kept: merged dates and amounts, 中央公園, 梅まつり, お送り (humble お＋stem).
- Teach words trimmed from 27 to 21 (誕生日, 四角い, 首, 実家, マフラー, ぴったり dropped as known or minor).
- Probes (real JMdict, /tmp/sidequest-day60-gift-mama, not committed): 61 probes (13 clerk_hi, 16 addr, 17 when_q, 15 date_q) incl. wrong ones (私の住所です, はい、お願いします, 届きますか, 二月一日／三日／明後日). 59/59 on the first run; 見ているだけです then moved from rejected to a branch (just_looking): 61/61.
- Length: 25 nodes.

## Decisions

(controller's language review)

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
