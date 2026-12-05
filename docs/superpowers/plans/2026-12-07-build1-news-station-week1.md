# Build 1: News, station, away scenes, Week 1 (days 4–7) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the daily news screen, the station and scenes away from the town map, day dates, and the first four days of Month 1 (days 4–7: 11 quests and 4 news items).

**Architecture:** News items are YAML content compiled with the same `TextCompiler` as quests (furigana, readings, senses) into `public/content/news/dayN.json`, shown on an optional two-column screen whose picked words become review cards. Scenes away from the map are ordinary quests in day slots marked `away: <place>`, started from the station building, shown over a backdrop image; a line node can switch the backdrop. Week 1 content follows the Stage 2 quest workflow.

**Tech Stack:** existing (Vite, TS strict, Phaser town, zod, Vitest + jsdom, kuromoji, ts-fsrs, idb-keyval, tsx scripts). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-02-month-1-outline.md` (calendar for days 4–7, and its "Calendar and flags", "Away-from-town scenes" and "News" sections). Base design: `docs/superpowers/specs/2026-11-29-sidequest-design.md`. Authoring rules: `content/AUTHORING.md`.

**Branch:** `month1` (from `stage2`; PR #2 is still open against `main`). Rebase onto `main` once PR #2 merges.

## Global Constraints
- No new npm dependencies. Backdrops are generated SVG placeholders (no binary art in the repo).
- News is written for the game: fictional, set in the game's town, `source: authored`, never copied or adapted from NHK or any real outlet. 3–6 sentences, easy-news style (short sentences; week 1 very easy).
- Reading the news is optional and never blocks a slot. A day with no news file shows no news button.
- Picked news words become review cards exactly like tapped words (`word:<base>`, the article sentence as the example) and respect vault-known words (no card).
- Everything Stage 2 established still holds: R15, R22, `senses:`/`readings:`, accept grids, `review:` status, the Gemini spending guard, `VAULT_DIR` optional, no Finnish shown, romance `f-m` only.
- Subagent implementers: model `sonnet`, effort `medium` for mechanical tasks; quests are written by `opus` (the Stage 2 ruling) and get an Opus language review.
- Day N's date = 2026-11-29 + N days.

## Review Focus
1. A day with no news file (e.g. a later sick day) → no button, no error, the day plays normally. *(Task 5)*
2. Picking the same word twice, or a word the vault marks known → no duplicate card, no card for known words, the notes column shows it once. *(Task 5)*
3. An `away` slot whose place has no entry in `content/places.yaml` → a validator error naming the place, not a broken image at runtime. *(Task 3)*
4. Interacting with the station when the next slot is not an away slot, or an away slot when the player is elsewhere → nothing starts (same rule as other doors). *(Task 3)*
5. A Stage 2 save (no `news` field, `return_day` unset) → loads unchanged; week 5 logic later treats unset `return_day` as 29. *(Tasks 1, 5)*

## File Structure

| File | Responsibility |
|---|---|
| `content/AUTHORING.md` | Gains the Stage 2 quest lessons and a "News items" section |
| `src/content/schema.ts`, `compiled.ts`, `compiler.ts`, `issues.ts` | `date` on days; `away` on slots; `backdrop` on line nodes; news schema + compile + checks |
| `content/places.yaml` (new) | Away places: `id`, Japanese `name` |
| `scripts/gen-backdrops.ts` (new) → `public/backdrops/<id>.svg` | Placeholder backdrops |
| `scripts/gen-town-map.ts`, `public/maps/town.json` | The station building |
| `src/ui/backdrop.ts` (new), `src/app.ts`, `src/ui/hud.ts` | Showing backdrops; HUD place name; the news button |
| `src/ui/newsScreen.ts` (new), `src/save/storage.ts` | The news screen; `news` field in the save |
| `scripts/lib/pipeline.ts`, `scripts/build-content.ts`, `scripts/export-review.ts`, `scripts/ai-review.ts`, `src/content/runtime.ts` | News in the build, review export, Gemini review, runtime loader |
| `content/news/day4.yaml`…`day7.yaml`, `content/days/day4.yaml`…`day7.yaml`, `content/quests/day4/…day7/…`, `content/grammar/*`, `content/characters.yaml` | Week 1 content |

---

### Task 1: Authoring lessons, day dates, 山口さん, `return_day`

**Files:**
- Modify: `content/AUTHORING.md`, `src/content/schema.ts` (DaySchema), `src/content/issues.ts` (checkDay), `content/days/day1.yaml`…`day3.yaml`, `content/characters.yaml`, `content/quests/day3/family-line.yaml`, `tests/content/day3-family-line.test.ts`
- Test: `tests/content/schema.test.ts`, `tests/content/issues.test.ts`

**Interfaces:**
- Produces: `DaySource.date?: string` (`YYYY-MM-DD`); character id `yamaguchi` (`{ name: 山口さん, reading: やまぐちさん }`); flag `return_day` ∈ `28 | 29 | 30 | 31` (number) set by `day3-family-line`.

- [ ] **Step 1: AUTHORING.** Add a section "Lessons from Stage 2" with these rules (one line each): every combination a menu/document shows must be orderable; decision forms (〜にします／〜でいいです／〜にしようかな) and present-tense ありがとうございます count as answers; never reject a realistic answer the scene doesn't pin down (branch other plausible numbers instead); a bare はい that skips the drilled phrase is rejected; a choice option's `en` must not give away the etiquette slip; hint paraphrases stay in the scene's register; etiquette notes describe today's usage, hedged; check schedule maths against the in-game date; trace every branch for continuity; after one decline, a loop offers only the remaining options; use accept grids for prefix × core. (Source: the Stage 2 reviews.)
- [ ] **Step 2: Failing tests.** schema: `date: 2026-12-03` parses; `date: 3 Dec` is rejected. issues: a day whose `date` ≠ 2026-11-29 + `day` gives a warning naming both dates. day3-family-line test: answering the 29th sets `return_day: 29`; 28/30/31 set their numbers; a New Year answer sets 31; the undecided path sets nothing.
- [ ] **Step 3: Implement.** `date` regex `^\d{4}-\d{2}-\d{2}$` and a real-date check; add `date` to days 1–3 (2026-11-30, -12-01, -12-02); add `yamaguchi` to characters.yaml (day 3 keeps its 下の階の人 label); add `effects: { flags: { return_day: N } }` on the matching branches of `ask_when` in family-line.yaml (no wording change).
- [ ] **Step 4: Run** `npm test && npm run validate` — pass, 0 errors.
- [ ] **Step 5: Commit** `feat: day dates, 山口さん, return_day flag; authoring lessons`

### Task 2: The station building

**Files:**
- Modify: `scripts/gen-town-map.ts`, `public/maps/town.json`
- Test: `tests/game/map.test.ts`

**Interfaces:** Produces location id `station`, roof label `駅`.

- [ ] **Step 1: Failing tests** in map.test.ts: `has a station door with a path tile below it`; `labels it 駅`; the existing reachability test covers it.
- [ ] **Step 2: Implement** a building letter `E`/`e`, location `station`, name `駅`, in the open area right of the player start (rows 15–18, columns ~22–27), with a `#` path from its door to the road network; keep 30×20, don't renumber tiles; `npm run gen-map`.
- [ ] **Step 3: Run** `npx vitest run tests/game/map.test.ts` — pass. The controller does the browser check.
- [ ] **Step 4: Commit** `feat: station building`

### Task 3: Away scenes and backdrops

**Files:**
- Create: `content/places.yaml`, `scripts/gen-backdrops.ts`, `public/backdrops/*.svg`, `src/ui/backdrop.ts`
- Modify: `src/content/schema.ts` (QuestSlot, LineNode), `src/content/compiled.ts`, `src/content/compiler.ts`, `src/content/issues.ts`, `scripts/lib/pipeline.ts`, `src/content/runtime.ts`, `src/app.ts`, `src/ui/hud.ts`, `src/ui/dialogue.ts`, `src/ui/styles.css`, `package.json` (`"gen-backdrops"`), `CLAUDE.md`
- Test: `tests/content/schema.test.ts`, `tests/content/pipeline.test.ts`, `tests/ui/backdrop.test.ts`, `tests/app.test.ts`

**Interfaces:**
- Produces:
  - `content/places.yaml`: `places: { <id>: { name: <Japanese> } }`, ids `^[a-z0-9-]+$`. Week 1 needs `aquarium: 水族館`, `zoo: 市の動物園` and `station-shops: 駅前の商店街` (the 100円ショップ). The famires is in town, so it needs no place.
  - QuestSlot gains optional `away: string`; an away slot must have `location: station`.
  - LineNode gains optional `backdrop: string` (a place id): from that node on, the backdrop switches.
  - `CompiledDay` slots keep `away`; `public/content/places.json` = `{ [id]: { name } }`; `loadPlaces(): Promise<Record<string, { name: string }>>`.
  - `showBackdrop(root: HTMLElement, placeId: string | null): void` in `src/ui/backdrop.ts` (null removes it); image path `${BASE_URL}backdrops/<id>.svg`.
  - HUD status gains the place: `dayLabel(day, time, weekday)` + ` ・ <place name>` while an away quest runs.

- [ ] **Step 1: Failing tests.**
  - schema: an away slot with `location: home` is rejected (message names `station`); `backdrop: aquarium` on a line node parses.
  - pipeline: a slot `away: nowhere` gives an error naming `nowhere`; a line node `backdrop: nowhere` likewise (Review Focus 3).
  - backdrop: `showBackdrop(root, 'aquarium')` adds one `.backdrop` element with the SVG url; calling it twice keeps one element; `null` removes it.
  - app: with an away slot next, interacting with `station` starts that quest and shows its backdrop; interacting with `home` does nothing; when the next slot is not away, `station` does nothing (Review Focus 4); after the quest the backdrop is removed.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** `gen-backdrops` writes one SVG per place (soft gradient in style D colours + the Japanese name in DotGothic16, 1280×720); commit the SVGs. The dialogue controller emits backdrop changes from line nodes (forward the node's `backdrop` to app, which calls `showBackdrop`). Document `away`, `backdrop` and `places.yaml` in AUTHORING.md and the command in CLAUDE.md.
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run validate` — pass.
- [ ] **Step 5: Commit** `feat: away scenes with backdrops, started from the station`

### Task 4: News content pipeline

**Files:**
- Modify: `src/content/schema.ts`, `src/content/compiled.ts`, `src/content/compiler.ts`, `src/content/issues.ts`, `scripts/lib/pipeline.ts`, `scripts/build-content.ts`, `scripts/validate.ts`, `scripts/export-review.ts`, `src/content/review.ts`, `scripts/ai-review.ts` (+ `scripts/lib/quest-id.ts`), `src/content/runtime.ts`, `content/AUTHORING.md`, `content/REVIEWING.md`
- Test: `tests/content/news.test.ts`, `tests/content/pipeline.test.ts`

**Interfaces:**
- Produces:
```ts
// content/news/dayN.yaml
NewsSchema = { day: number; headline: string; text: string; en: string; source: 'authored'; review: 'unreviewed'|'ai-checked'|'human-reviewed'; readings?: Record<string,string>; senses?: Record<string, SensePin> }
type CompiledNews = { id: string /* 'news-day4' */; day: number; headline: RichText; sentences: RichText[]; en: string; review: string }
// public/content/news/dayN.json = { news: CompiledNews; dict: QuestDict }
loadNews(day: number): Promise<{ news: CompiledNews; dict: QuestDict } | null>   // null when missing (404 / HTML fallback)
```
  - `sentences` = `text` split after 。！？ (keep the punctuation), each compiled with `TextCompiler(ctx, readings, senses)`.
  - Review ids: `news-dayN` accepted by `export-review` and `ai-review` (quest-id regex widened to allow it); the export lists headline, sentences with readings, en; the Gemini prompt uses the same export (REVIEWING.md gets a short "news items" paragraph: check naturalness of news style, facts consistent with the game, no real people/events).

- [ ] **Step 1: Failing tests** (news.test.ts): parses a valid item; rejects `{player}` in text; rejects `source` other than `authored`; compiles sentences split on 。 with tokens and readings; a `readings:` override applies; validator: `day` without a matching day file → error; fewer than 3 or more than 6 sentences → warning; build writes `news/day4.json`; `loadNews(99)` → null.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** reusing `TextCompiler` (no second tokenizer path). News teaches nothing by itself (no `teach`), so R22 doesn't apply.
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run validate` — pass.
- [ ] **Step 5: Commit** `feat: news items compiled like quests`

### Task 5: The news screen

**Files:**
- Create: `src/ui/newsScreen.ts`
- Modify: `src/app.ts`, `src/ui/hud.ts`, `src/save/storage.ts`, `src/ui/styles.css`
- Test: `tests/ui/newsScreen.test.ts`, `tests/save/storage.test.ts`, `tests/app.test.ts`, `tests/ui/styles.test.ts`

**Interfaces:**
- Consumes: Task 4 `loadNews`, `CompiledNews`; existing `renderRichText`, `furiganaRule`, word popup, `App.learn`.
- Produces:
  - `SaveData.news?: Record<string /* day */, { read: boolean; picks: string[] /* bases */ }>` (optional; version stays 1).
  - `class NewsScreen { constructor(root: HTMLElement, deps: { news: CompiledNews; dict: QuestDict; settings: Settings; srs: Srs; vaultKnown: ReadonlySet<string>; picks: string[]; onPick(base: string, sentence: RichText): void; onUnpick(base: string): void; onClose(): void }); open(): Promise<void> }`
  - HUD: `setNews(available: boolean, read: boolean)` shows a `今日のニュース` button in the status bar (a dot when unread); `HudDeps.onNews(): void`.
- Layout (style D): two columns. Left: headline (DotGothic16) + sentences, furigana per the setting, every content word tappable. Tapping a word shows the existing popup with an extra button `メモに追加`. Right: `メモ` column listing picked words (label · reading · meaning) with a `×` to remove; empty state `気になる言葉をタップしてね`. Bottom: `とじる`. Under 900px the columns stack.

- [ ] **Step 1: Failing tests.**
  - newsScreen: renders the headline and all sentences; tapping a word then `メモに追加` calls `onPick(base, sentence)` once and lists it; adding the same base again does nothing (Review Focus 2); a vault-known base can be added to the notes but `onPick` reports it so the app skips the card (assert in app test); `×` calls `onUnpick`; `とじる` resolves `open()`.
  - storage: a Stage 2 save without `news` loads unchanged (Review Focus 5); a save with `news` round-trips.
  - app: with news for the current day the HUD shows the button; opening and closing marks `read: true`; a pick creates `word:<base>` in SRS with the article sentence as example; with no news file for the day, no button and no error (Review Focus 1); slots stay playable whether or not the news is read.
  - styles: `.news-screen` uses two columns (`grid-template-columns`) and stacks under 900px.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** Picks also feed the vault export (they're ordinary SRS items). The news screen is not available during a quest (same `canOpen` rule as the menu).
- [ ] **Step 4: Run** `npm test && npm run typecheck` — pass.
- [ ] **Step 5: Commit** `feat: the news screen with a word-notes column`

### Task 6: Week 1 news items (days 4–7)

**Files:** `content/news/day4.yaml`…`day7.yaml`, `content/reviews/news-day4.md`…`news-day7.md`, `tests/content/week1-news.test.ts`

Topics (from the outline): day 4 寒波 (cold snap this weekend), day 5 空き巣 (a break-in in the next block — calm, no injuries, police advice to lock up), day 6 パンダの赤ちゃん (a cub born at the zoo — good news), day 7 イルミネーション点灯 (the station illuminations are lit — good news). Each 3–5 short sentences, very easy news style (です／ます, 〜によると, 〜そうです at most once), fictional names and places only (the town, 駅前, 市の動物園).

- [ ] **Step 1:** Write the test: all four compile with 0 errors; each has 3–5 sentences; day 5 mentions 鍵 (it feeds `day5-sato-burglary`); no `{player}`.
- [ ] **Step 2:** Write the four items; `npm run validate` → 0 errors.
- [ ] **Step 3:** `npm run export-review news-dayN` and `npm run ai-review news-dayN` once each; record decisions; set `review: ai-checked`.
- [ ] **Step 4: Commit** `content: week 1 news`

### Tasks 7–17: Week 1 quests

Each quest task follows the **Common steps** of the Stage 2 plan (`docs/superpowers/plans/2026-11-30-stage2-days-2-3-vault.md`, "Tasks 11–19"): `vault-suggest` first; failing test in the Day 2–3 style; YAML per AUTHORING (incl. the lessons from Task 1); `validate` 0 errors; `export-review`; `ai-review` once; decisions; `ai-checked`; commit `content: <id>`. Browser play is batched by the controller after Task 17. The first quest of a day creates `content/days/dayN.yaml` (with `date`, `weekday`, `title` 四日目／五日目／六日目／七日目); the last appends the review slot.

| Task | Quest | Slot | Must include | Target grammar (vault) |
|---|---|---|---|---|
| 7 | `day4-ticket-split` (creates `day4.yaml`, 木曜日, 2026-12-03) | office 昼 | Starting the split ticket from day 3's estimate; 田中先輩 checks progress; what's done first, then what | V1てから、V2 |
| 8 | `day4-konbini-oden` (+ review slot) | konbini 夕方 | おでん by the counter, hot drinks; 寒くなりましたね small talk with the clerk; reference the day's news | い-adj（～く）／な-adj・N（～に）なります |
| 9 | `day5-sato-burglary` (creates `day5.yaml`, 金曜日) | home 朝 | 佐藤さん about the break-in in the news; her friend's bag was stolen (被害の受身); locking up; `sato` relationship touch | N1（人）はN2（人）にN3をV受身形 |
| 10 | `day5-bonenkai-signup` | office 昼 | The 忘年会 sign-up sheet (document); 部長 said…; passing 部長's message on to 田中先輩 | …と言っていました／…と伝える |
| 11 | `day5-aquarium-plan` (+ review slot) | home 夜 | LINE with ハルト: how to get to the aquarium tomorrow (train, which exit, where to meet). Branches: `aquarium_date` and not `weekend_busy` → aquarium; otherwise → the zoo to see the panda cub from tomorrow's news (the aquarium waits for day 14). Sets `day6_plan: aquarium | zoo` | N（場所）へ／N（乗り物）で／N（人）と · どうやって／どのN |
| 12 | `day6-train` (creates `day6.yaml`, 土曜日) | station 朝 | Buying a ticket / IC card top-up, the transfer, a short delay announcement (document) | V辞書形／Nの＋途中で |
| 13 | `day6-aquarium` | station, `away: aquarium` 昼 | If `day6_plan` is aquarium: the date — what can you see, which is your favourite (関係節: あそこで泳いでいる魚). If zoo: the first line sets `backdrop: zoo`; the panda cub and the other animals, same grammar | Nが見えます／Nが聞こえます · N［の中］で［疑問詞］がいちばんadjですか · 関係節 |
| 14 | `day6-aquarium-dinner` (+ review slot) | famires 夜 | A short dinner; talking about the day; plans for tomorrow's 肉じゃが (if `promised_to_cook`) | 普通形と思います |
| 15 | `day7-100yen` (creates `day7.yaml`, 日曜日) | station, `away: station-shops` 昼 | The 100円ショップ hunt for kitchen things (〜用); finding things by the shelf signs (document) | 〜と書いてあります |
| 16 | `day7-nikujaga` | home 夕方 | Cooking 肉じゃが for ハルト from a recipe (document) as promised; `nikujaga_salty` from day 1 → he jokes about salt; if not `promised_to_cook` → cooking for herself and inviting him next time | V辞書形/Vた形/Nの＋とおりに · V(ます-vartalo)ながら |
| 17 | `day7-mama-line` (+ review slot) | home 夜 | Family LINE: 母 checks on her, the cold weather, the year-end trip (reads `return_day`) | 普通形の疑問文と助詞の省略 |

Characters: 山口さん (`yamaguchi`) does not appear in week 1. The junior arrives in week 2.

### Task 18: Closing check

- [ ] `npm test && npm run typecheck && npm run validate` (with and without `VAULT_DIR`) clean.
- [ ] `npm run vocab-report`: days 4–7 each ≥ 30% carried; every week-1 quest links ≥ 1 vault grammar point.
- [ ] Browser play with `?now=` from day 4 to the end of day 7 (both `day6_plan` routes; the news screen each morning; the station and the backdrops).
- [ ] Update CLAUDE.md "Project status" (days 1–7, news, away scenes) and commit `docs: build 1 status`.
