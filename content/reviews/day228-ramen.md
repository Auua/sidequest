# Review: day228-ramen

prompt: content/REVIEWING.md · input: review/day228-ramen.md

No Gemini in Build 33: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; the town building `ramen` (the shop near the office) 夜 七時, Thu 15 July (ruling 5; hot and humid). 23 nodes. No variants: the player is plain to 藤井さん and 鈴木さん and polite to the 店員, with no first person in the options; the typed answer takes 私は／僕は／俺は／私も… freely.
- Company: 鈴木さん's idea, to celebrate 藤井さん's first call (day228-fujii-call); 藤井さん made the call back at four (井上さん will ask 松田さん about the red; nothing decided).
- Why ご注文は at a ticket-machine shop (canon 3/135/145/200: 食券): tonight the machine is broken; a notice says orders are taken at the seat and paid at the till on the way out. The menu is day 200's (with 【夏限定】冷やし中華 950円), shown as a paper menu on the counter.
- 藤井さん, who always has 醤油 (canon 135/145/200; her father), tries 冷やし中華 because today is special; her father: どんなに暑くたって、醤油ラーメン. 鈴木さん: こんなに暑くたって、熱い味噌ラーメン (sweating is the point).
- Slip: c_call option 3 (「すみません、ご注文、いいですか」: ご on her own order) → slip_call (鈴木さん whispers; the 店員 smiles) → c_call_again. Etiquette hedged: ご honours the other person's act; customers say 注文、いいですか or just すみません (the note's own point).
- Targets (all-profile nodes, no variants; checked by the test):
  - g-gochuumon-wa: staff_ask (お待たせしました。…ご注文は？), staff_confirm (ご注文は、以上でよろしいですか).
  - g-wo-kudasai: suzuki_order (味噌ラーメンを一つと、餃子を一つください), fujii_order (冷やし中華を一つください — the plan's sentence).
  - g-tatte: suzuki_hot (こんなに暑くたって: the い-adjective form, new vs day138 and day228-fujii-call), fujii_dad (どんなに暑くたって).
- Typed `order` (the menu rule: every dish × size／topping × side is orderable): generated grids — {ラーメン, 醤油ラーメン, 味噌ラーメン, つけ麺} × {plain, の大盛り, 大盛りの〜, 〜大盛り, に味玉, にチャーシュー, の大盛りに味玉} × {—, 餃子, ライス, both}, counted (を一つ／一つ … ください／お願いします／bare) and uncounted (をください, をお願いします, ください, お願いします, で, でお願いします, にします, bare), plus 私は／僕は／俺は forms. 冷やし中華 orders (and 私も同じの…) → branch b_same (藤井さん: 一緒ですね) then rejoin. Bare 醤油／味噌をください (the seasoning), sides alone, 二つ／三つ, other dishes — misses. Probe (real dictionary): 63 probes × 2 profiles, 0 mismatches (kana, digits 1つ, fillers, final punctuation).
- Pins: 故障 1267180/1, 会計 1198430/4, 以上 1155120/5, 分 1502860/2 (三人分); gloss 冷やし中華; 言い出し with `base: 言い出す`.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. The broken 券売機 (canon has one) explains why the staff take the order. Set `review: ai-checked`.
