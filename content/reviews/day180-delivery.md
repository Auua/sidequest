# Review: day180-delivery

prompt: content/REVIEWING.md · input: review/day180-delivery.md

No Gemini in Build 26: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 夜 (ruling 6; C). 25 nodes, 22 teach words. No variants (the player is polite to the 配達の人 and 佐藤さん; her options to herself have no first person).
- Reads `dehumidifier` (set by day179-dehumidifier, agent D): `open` branches to `bought` (the 駅前の家電量販店, yesterday) or `ordered` (neutral: 注文しておいた除湿機); both rejoin at `damp`. The model is not named (D chooses it); slot 八時〜九時 as the dispatch fixed, arrival 八時二十分.
- Targets (every profile, no variants, on every path):
  - g-jidoushi-tadoushi: plug (電源を入れた — 他動詞), check (タンクがきちんと入っていないと、電源が入りません — 自動詞), fixed (タンクを外して…入れ直すと…電源が入った — both in one line). New vs day8-release (a server stopped/started) and day27-sato-mochi (a tidied room).
  - g-jidoushi-te-iru: damp (除湿剤の色が、もう変わっている), check (入っていない), fixed (緑のランプがついている), wait (もう水がたまっている). New vs day14-water-heater (a red lamp on a broken heater) and day141-fujii-bed (an open door, a lamp on) — here a lamp that means it works, and water collected.
- Etiquette: c_open option 1 (opening the box in the corridor) → sato_slip → c_open_again (the other two). Hedged: the shared corridor is everyone's way out; most buildings ask residents not to leave things there.
- No typed node (the plan row is C).
- New canon chosen: 佐藤さん coming back from 美和さん's at about 八時二十分 (no rain that night; the close says it still isn't raining); the 管理会社's notice by the lift; the tank not pushed in; a glassful of water after an hour.
- Pins: のぞく 1470840/1 (to peek). Readings: 八時二十分, 九時半, 一時間, 除湿機, 除湿剤, 家電量販店, 取扱説明書, 押し入れ, 夜分, 入れ直す.
- validate warnings kept: see the YAML header.
- Sources: all authored (Tatoeba has no 除湿機 sentences).

## Claude review (2026-12-27)

Read in full. plug: 「電源を入れた。……あれ？ 何も起きない」 contradicted itself → 「電源を入れようとした。」 (入れる／入る pair kept with check and fixed). 佐藤さん (３０６) next door to the player (３０５) agrees with canon. Set `review: ai-checked`.
