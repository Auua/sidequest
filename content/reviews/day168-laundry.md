# Review: day168-laundry

prompt: content/REVIEWING.md · input: review/day168-laundry.md

No Gemini in Build 24: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station away `coin-laundry` 昼 (ruling 8; C T). Sun 16 May: the winter 掛け布団 washed before it goes into the 押し入れ. 23 nodes, 21 teach words. News 168 (clear and dry, a perfect washing day, big duvets in coin laundries' washer-dryers) matches open/owner_hi.
- Facts chosen: the one big machine (canon day 41) has a 布団コース: washing to drying 約八十分, 千四百円 (fourteen 百円玉); the owner (店の人): at the クリーニング屋 a duvet is 四千円 and takes a week; let it cool before putting it away (damp). A young mother (walk-on) waits next: her child spilt juice on her duvet.
- Targets (every profile, no variants):
  - g-renyou-chuushi: label (the machine's instructions: 布団を丸め、…ドアをしっかり閉め、…百円玉を入れ、…), load (narration: ひもで縛り、), notice (【お願い】…すぐに取り出し、次の方にお譲りください). Written style, as the note says. New vs day92 (a written appraisal).
  - g-ryou-mo: coins (百円玉が、十四枚も要る), owner_price (四千円もする; 一週間もかかる), owner_wait (八十分もある). New situations vs day31 (卵を十個も, 三十分も並んだ, 千二百円もする); I avoided the plan's 千二百円もする because day31 has exactly that.
  - g-demo-rei: owner_wait (お茶でも飲んできたら？), close (パンでも買っていこう); also in wait's options (not taught there). New vs day34.
- Typed: ask_q, asking whether the duvet can be washed (洗えますか／洗えるでしょうか／洗っても大丈夫ですか／洗いたいんですが… grids). Probe with the real JMdict: 54/54 as expected (42 accepted incl. kana and fillers, 12 rejected: はい, 洗います, 洗えません, いくらですか, 布団コースはいくらですか, 洗ってください…). A price question is in no list (the prompt asks whether it can be washed).
- Etiquette: wait option 3 (shop at leisure, come back whenever) → slip (the only big machine; someone waiting) → again (alarm | wait here). Hedged note; it matches the shop's notice shown just before.
- Speech: 店の人 friendly plain-polite; the young mother polite; the player has no spoken line except options (no first person, no male variants).
- Readings: 洗濯日和 (authored gloss), 掛け布団, 押し入れ, 今日中 きょうじゅう, 縛っ／縛り／閉め／取り出し with base, 声をかけ merged (声をかける), merged numbers. Pin: 譲る 1357030/2.
- validate warnings kept: merged numbers, 洗濯日和 (gloss), 洗える (hints only), せる (お待たせしました).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile (f-m variants have their own options); checked against canon (rooms 305/306, 山口さん below, 佐藤さん's late husband and 金魚, the navy 学業 お守り, the June match) and news 167–168; no changes. Set `review: ai-checked`.
