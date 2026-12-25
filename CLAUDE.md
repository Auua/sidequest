# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

`sidequest` is a browser game for learning Japanese: a pixel-art top-down town with slice-of-life quests (work and software problems, shopping, cooking, romance). Days 1–140 (Months 1–4) are playable: Stage 1 (engine, day 1), Stage 2 (days 2–3, the learning-vault link, practice export), Build 1 of Month 1 (a daily news item with a word-notes screen, the station and scenes away from the town map with backdrops, days 4–7), Build 2 (days 8–14; typed answers also accept kana numbers, other standard spellings of the same words and leading fillers; a faster content build), Build 3 (days 15–21, planned from the N5–N3 grammar coverage map `docs/superpowers/specs/2026-12-19-grammar-coverage-map.md`; typed answers also accept spoken contractions and final ね／よ／だよ, 下さい／頂く kanji, and digits for kanji numerals) and Build 4 (days 22–29: Christmas, the 大掃除 and 仕事納め; the 銭湯 is a walkable town building, the Christmas restaurant an away place; content reviewed by Claude instead of Gemini) and Build 5 (days 30–35: the 新幹線 home, New Year at the family home and back to town; scenes at the 実家 are no-walk slots started from the HUD's 続ける button, and a day slot can depend on a story flag with `if`) and Build 6 (days 36–42: the new work year, the 大川商事 project kickoff, ハルト's friends, the misunderstanding begins; a slot with `spawn: station` puts the player at the station when she comes back to town) and Build 7 (days 43–49: the misunderstanding and making up, the appraisal, the disaster drill, a new neighbour; kana いただけませんか matches 頂けませんか) and Build 8 (days 50–56: the project crunch and demo, the junior, eye strain, 佐藤さん's slip, a weekend at the snowy onsen town 雪野温泉 with a ski lesson; f-m travels with ハルト, other profiles alone; typed でしょ／でしょう, 私／わたし and とく／ておく match) and Build 9 (days 57–63: the souvenirs and the January retrospective, city hall and the bank, the dentist, a present for 母, 恵方巻, a lost tourist, a haircut, the plum festival; in f-m ハルト's parents want to meet her; a typed 11時間 matches 十一時間 written with a split reading) and Build 10 (days 64–70: development starts and she leads the junior, 母's birthday, 節分 and 豆まき with the neighbours, Valentine's chocolate, hay fever, handmade chocolate; in f-m the visit to ハルト's parents is set for Sat 13 Feb; a typed 1通 matches 一通) and Build 11 (days 71–77: the client's change request, the 手土産 and のし, keigo practice (謙譲語), an outfit and a rehearsal, telling 母, Valentine's Day; in f-m she meets ハルト's parents at their home on Sat 13 Feb, other profiles visit the strawberry market; a typed 101時間 no longer matches 十一時間) and Build 12 (days 78–84: transfer rumours, medical receipts and the tax office, the cousin's exam, reviewing the junior's code, 春一番 and the lost scarf, 田中先輩's transfer to 横浜, the city marathon, a 肉じゃが recipe, ひな人形 with 蓮くん; 百一時間 compiles to 101時間; vitest workers get an 8 GB heap) and Build 13 (days 85–91: she organises 田中先輩's farewell party and books it by phone, hay-fever masks, the cinema and a taxi in the rain, collecting for the gift, the handover, 山口さん's strawberries, おじいちゃん's 米寿 invitation, the konbini, choosing the gift, the bakery, a walk with ハルト, helping 美和 move, tea with 佐藤さん; typed digits combine with other kanji spellings, e.g. 5月5日は子供の日) and Build 14 (days 92–98: the year-end deadlines and the call with 小林さん, the junior's first-year review in written style, the farewell speech, ちらし寿司 and ひな祭り at 佐藤さん's, the last team lunch, 田中先輩's farewell party at まるや, the 新幹線 home, おじいちゃん's 米寿 and the relatives, おばあちゃん's morning stories; a typed 13名 matches 十三名) and Build 15 (days 99–105: she takes over 田中先輩's client and the 予約システム, the team 花見 plan, いとこの美咲ちゃん's wedding invitation and the reply card, the post office, the dentist, 田中先輩's last week and last day, the new train timetable, the coin laundry, a call with 母, White Day, 佐藤さん, a month-end diary; in f-m a café date and White Day with ハルト) and Build 16 (days 106–112: 高橋さん from the 大阪支社 is announced as the new senior, 田中先輩 on leave in 横浜, the road detour, the ご祝儀袋 for 美咲ちゃん's wedding, the year-end report in written style, 陽太くん's primary-school graduation, the team 花見 fixed for Fri 2 Apr and the park rules, 西村さん's farewell, a day trip to the temple town 月見町 (f-m with ハルト, other profiles alone), 佐藤さん's おはぎ for お彼岸, the room-206 student moves out) and Build 17 (days 113–119: the wedding plans with 母 and a dress, a video call with 高橋さん, 山口さん's library job, the first blossoms on the riverside detour, the team 花見 shopping list, 高橋さん's introduction mail, 夜桜 on the lanterns' first night (f-m with ハルト, others with 美和さん), renewing the マイナンバーカード certificate at city hall, 鈴木さん's April goals, a rainy Saturday, おばあちゃん's tablet video call, writing the ご祝儀袋, the cousin's request for a reception message; in f-m ハルト fixes their 花見 for 3 Apr and mentions his birthday; typed digit+万 amounts such as 3万円 match 三万円) and Build 18 (days 120–126: the 予約システム manual in written style and the words to avoid in a wedding speech, a desk for the new hire 藤井さん, the last day of the fiscal year, 高橋さん and 藤井さん arrive on 1 April and an April Fool's chat, tools for 藤井さん, the team 花見 and 高橋さん's welcome, a spring storm and 藤井さん moving into room 206, 佐藤さん, the coin laundry, a call with 母; in f-m ハルト's birthday plan with 中村さん, his present and his 花見 the day after the storm) and Build 19 (days 127–133: the health-check questionnaire and the yearly health check, dinner at 佐藤さん's with 藤井さん, 藤井さん's first mistake and 鈴木さん mentoring her, ヒノキ pollen at the pharmacy, the reception message and the message card, leaving work early and the 新幹線 home, いとこの美咲ちゃん's wedding at ホテルさくら坂 (the reception desk, the ceremony and her message, the family evening at the 実家), the お守り for 陽太くん and back to town; in f-m ハルト's birthday dinner at ルーチェ) and Build 20 (days 134–140: the health-check results, the wedding photos in a family LINE group, ramen with 藤井さん and 鈴木さん, buying a bicycle and its 防犯登録, 佐藤さん on bicycle rules, 小林さん brings his new colleague 松田さん, a tea break, 母's Golden Week call, booking the Golden Week 新幹線, a drink with 高橋さん at まるや, the 中央公園 flea market, 佐藤さん's basket cover, spring cleaning; in f-m 母 invites ハルト home for Golden Week, a bike ride and his nerves; content scripts run with an 8 GB heap). Month 5 is outlined in `docs/superpowers/specs/2026-12-25-month-5-outline.md`. The game design is `docs/superpowers/specs/2026-11-29-sidequest-design.md`; the month outlines are `docs/superpowers/specs/2026-12-0*-month-*-outline.md`; plans are in `docs/superpowers/plans/`.

## Architecture

Vite + TypeScript 7 (strict, `noUncheckedIndexedAccess`), Phaser 3 for the town only; all text (dialogue, furigana via `<ruby>`, typed input, hints, popups, review) is an HTML layer over the canvas, built with `textContent` (no `innerHTML`).

- `src/content/`: quest YAML schema (zod), the build-time compiler and validator (`compiler.ts`, `issues.ts`), compiled types, review export, runtime loaders for `public/content/`
- `src/engine/`: `QuestRunner` (one quest's node graph, hints, answers, teach events) and the day/story state
- `src/game/`: Phaser town scene, grid movement, keys, viewport, and the event bus to the HTML layer
- `src/lang/`: kuromoji tokenizer, JMdict/KANJIDIC2 lookup (build time), ruby splitting, answer normalization
- `src/save/`: the IndexedDB save (idb-keyval), validated with zod on load
- `src/srs/`: `ts-fsrs` wrapper and the SRS item (review card) built from a teach id
- `src/ui/`: dialogue and phone/LINE views, word popup, grammar note, body map, HUD menu, new-game and review screens, styles
- `src/app.ts` wires save, day flow, town, dialogue, review and HUD; `src/main.ts` mounts it
- `scripts/`: content build, validate, export-review, ai-review, fetch-data, map and tile generators

`public/content/` is generated by `npm run content` (gitignored); never edit it by hand. `data/raw/` (JMdict, KANJIDIC2, Tatoeba) comes from `npm run fetch-data` and is gitignored too.

## Content workflow

1. Write the quest YAML in `content/quests/dayN/` (rules in `content/AUTHORING.md`), any `content/grammar/g-*.yaml` it uses, and its slot in `content/days/dayN.yaml`.
2. `npm run validate`: 0 errors; fix or justify warnings in a YAML comment.
3. `npm run export-review <questId>` writes `review/<questId>.md`; its `(teach)` rows show each review card as `label · reading · gloss`.
4. `npm run ai-review <questId>`: Gemini cross-check (prompt `content/REVIEWING.md`), key `GEMINI_API_KEY` in `.env.local` (never commit or print it). Adds a run section to `content/reviews/<questId>.md`; see `docs/ai-gemini.md`. Spending is capped by local limits (one `.ai-usage.json` in the main checkout, shared by all worktrees; `AI_MAX_*` env vars): see "Spending safety" there.
5. Decide every finding under **Decisions** in `content/reviews/<questId>.md` (applied, or why not), re-validate, then set `review: ai-checked`. Gemini output is never applied automatically.

Vault (optional): set `VAULT_DIR` in `.env.local` to the learning vault folder. The build reads only its `.cc/index/` and links grammar notes through their `vault:` field (`public/content/vault-links.json`); unset, `validate` prints `vault: VAULT_DIR not set, vault checks skipped` and nothing else changes.

Rules the validator and AUTHORING enforce:
- **R15 `branches`:** when a typed question has two natural answers, both are accepted; the other direction goes in the input node's `branches: [{ accept, next }]`.
- **R22 teach words in own text:** a teach word must be a token of the node's own `text` (the card's sentence); options, accepted answers and hints do not count.
- **`senses:` pins:** a quest maps a surface or base to the JMdict entry (`id`, optional `sense` counted from 1) or an authored `gloss`, so the card and popup show the sense the scene means. A teach word with no entry and no gloss is an error.
- `readings:` overrides kuromoji readings (a multi-token key merges the tokens into one word); the card reading follows it. A value may be `{ reading, base?, baseReading?, pos? }` to also set the dictionary form or limit it to nouns, verbs or adjectives; `senses:` pins take `pos` too.

## Content rules

- Japanese in quests should start from real sources (Tatoeba, JMdict examples). Web novels and Weblio are references only: never copy web-novel text and never scrape Weblio.
- Every quest carries `review: unreviewed | ai-checked | human-reviewed`.

## Commands

- `npm install && npm run fetch-data` once (downloads JMdict, KANJIDIC2 and Tatoeba into `data/raw/`)
- `npm run dev`: Vite dev server on :5173 (`predev` runs `npm run content` first)
- `npm test`: all Vitest tests (no network). Single test: `npx vitest run tests/content/schema.test.ts -t "parses the konbini example"`. `tests/content/day1-cards.test.ts` uses the real JMdict and is skipped without `data/raw/`
- `npm run typecheck`: `tsc --noEmit`
- `npm run build`: content build, typecheck, then `vite build`; `npm run preview` serves the build
- `npm run content`: compile `content/` into `public/content/` (exits 1 on any validator error)
- `npm run validate`: compile without writing; prints issues and each quest's teach words; with `VAULT_DIR` set it also checks `vault:` links
- `npm run export-review [questId]`: write `review/<id>.md` for human / AI review
- `npm run ai-review <questId>`: Gemini cross-check into `content/reviews/<id>.md`
- `npm run vault-suggest [-- --jlpt N5,N4 --limit 20]`: with `VAULT_DIR` set, lists vault grammar worth a quest (shaky, then learning, then new) with whether it is linked and how many quests use it; exits 1 without `VAULT_DIR`
- `npm run build` copies `public/content` (including `vault-links.json`, `vaultKnown` and grammar `vault:` ids, i.e. personal study data) into `dist/`, so `dist/` must not be deployed publicly as-is
- `npm run vocab-report`: per day, how many teach ids were already taught or seen on earlier days (`dayN: X/Y carried (Z%)`); with `VAULT_DIR` set it also lists linked vault grammar with its quests and weak vault grammar no quest uses
- `npm run vault-merge -- <export.json> [--apply]`: merges a game export (menu "Export for vault") into the vault at `VAULT_DIR`. Dry run by default; with `--apply` it adds `Japanese/90 Paivakirja/Virheet/<date> <id>.md` mistake notes and edits only the `status:` (new/learning -> shaky) or `confidence:` (known, minus 1) frontmatter line. CRLF notes or notes missing the line are skipped untouched. Never deletes, never runs git. Needs `--` before the flags
- `npm run fetch-data`: download the dictionary and sentence data
- `npm run gen-backdrops`: draw `public/backdrops/<place>.svg` for each place in `content/places.yaml` (commit the SVGs)
- `npm run gen-map`: rebuild `public/maps/town.json` from the ASCII layout in `scripts/gen-town-map.ts`

The quest YAML schema is `src/content/schema.ts`, the authoring rules `content/AUTHORING.md`, the reviewer prompt `content/REVIEWING.md`, the scenario pool `content/SCENARIOS.md`, licensing obligations `docs/licensing.md`, and the Gemini notes `docs/ai-gemini.md`.

## Player profiles

A quest is compiled once per profile (`f-m | f-f | m-f | m-m`, meaning player gender then partner gender). Gendered wording goes in node `variants` with `when: { player?, partner? }`, not in copied files. Speakers are character ids from `content/characters.yaml` (`partner` = ハルト or ユイ). The player's kana name is `{player}` and is never allowed in `accept`. Anna plays `f-m`, so romance content is written for that profile first.
