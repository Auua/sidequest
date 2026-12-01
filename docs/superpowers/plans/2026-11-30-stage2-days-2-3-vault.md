# Stage 2: Days 2–3 and the learning vault — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two more playable days (Day 2, Day 3) on the Stage 1 engine, plus a read-only link to Anna's Obsidian learning vault (grammar suggestions, known-word furigana, coverage report) and an on-demand export/merge back into the vault.

**Architecture:** The vault is read at content-build time from `$VAULT_DIR/.cc/index/` by a script-side reader; only the bits each quest needs are compiled into `public/content/`. The browser never sees the vault. Practice data (wrong answers, hints) is recorded in the save and exported as a JSON file from the HUD menu; a Node script merges that file into the vault, dry-run by default.

**Tech Stack:** Vite + TypeScript 7 strict, Phaser 3 (town), zod, Vitest + jsdom, kuromoji, ts-fsrs, idb-keyval, tsx scripts (existing stack, no new dependencies).

**Branch:** a new branch `stage2` from `stage1` (Stage 1's PR #1 is still open), in its own worktree.

**Spec:** `docs/superpowers/specs/2026-11-30-stage2-design.md`. Base game design: `docs/superpowers/specs/2026-11-29-sidequest-design.md`. Authoring rules: `content/AUTHORING.md`.

## Global Constraints

- No new npm dependencies.
- `VAULT_DIR` comes from `.env.local` or the environment (use `parseEnv` from `scripts/lib/ai-review.ts`). Unset → every vault feature is off, build/tests/game unchanged, `validate` prints one line: `vault: VAULT_DIR not set, vault checks skipped`.
- The vault is read **only** through `$VAULT_DIR/.cc/index/manifest.json` and the shards it lists; `schemaVersion` must be `1`. Never read vault markdown at build time, never read `60 Lahteet/`. (`vault-merge` is the only code that reads or writes vault notes.)
- Vault id = base name of the record's `path` without `.md`. Ids are unique within a type; grammar ids and word ids (vocab + verb) are separate namespaces. A duplicate id within a namespace is a build error naming both paths.
- Vault data only ever lands in `public/content/` (gitignored). Tests use `tests/fixtures/vault/` only — never the real vault, never network.
- No Finnish shown in the game. Vault ids (which contain Finnish) are internal and never rendered.
- Hints stay Japanese → English. Romance is `f-m` only; build no placeholder for other profiles.
- Quests: written fresh in natural real-life Japanese; MnN dialogue/examples are never copied; Tatoeba/JMdict first. Every quest passes `npm run validate` with 0 errors, `export-review`, `ai-review` with decisions recorded, then `review: ai-checked`. R15, R22, `senses:`/`readings:` rules from `content/AUTHORING.md` apply.
- `vault-merge` never commits, pushes or deletes in the vault; without `--apply` it writes nothing.
- Never print, log or commit the Gemini key or the value of `VAULT_DIR`'s contents beyond counts.
- Subagent implementers: model `sonnet`, effort `medium` for mechanical tasks (Anna's standing rule); the controller verifies.

## Review Focus

1. `VAULT_DIR` set to a folder without `.cc/index/manifest.json` (wrong path, vault not pulled) → one clear error naming the expected file, not a stack trace or a silent skip. *(Task 2)*
2. A save written by Stage 1 (no practice/export fields) → loads unchanged, nothing backed up, new fields start empty. *(Task 7)*
3. A vault note whose frontmatter has no `status:`/`confidence:` line, or uses CRLF line endings → `vault-merge` reports it as skipped and leaves the file byte-identical. *(Task 9)*
4. "Export for vault" with nothing new since the last export → a message, no file download, last-export date unchanged. *(Task 8)*
5. `?now=` with an invalid date, or in a production build → ignored; the real clock and the real save are used. *(Task 1)*

## File Structure

| File | Responsibility |
|---|---|
| `src/dev/clock.ts` (new) | Dev clock from `?now=`, and the save key to use |
| `scripts/lib/vault.ts` (new) | Read + validate the vault index; word matching helpers |
| `scripts/lib/pipeline.ts` (modify) | Pass the vault into the build; vault issues; per-quest known words; vault links |
| `src/content/schema.ts`, `compiled.ts` (modify) | `vault:` on grammar notes; `vaultKnown` on compiled quests; `weekday` on days |
| `src/ui/richText.ts`, `src/app.ts` (modify) | Furigana + "no card" rule for vault-known words; practice recording; dev clock |
| `src/engine/runner.ts` (modify) | `practice` events for wrong answers and hints |
| `src/save/storage.ts` (modify), `src/save/vaultExport.ts` (new) | Practice log in the save; build the export file |
| `src/ui/hud.ts` (modify) | Export menu item; weekday in the badge |
| `scripts/vault-suggest.ts`, `scripts/vocab-report.ts`, `scripts/vault-merge.ts` (new) | Authoring and merge tools |
| `scripts/gen-town-map.ts`, `public/maps/town.json` | ラーメン屋 and ファミレス |
| `content/quests/day2/*`, `content/quests/day3/*`, `content/days/day2.yaml`, `day3.yaml`, `content/grammar/*`, `content/SCENARIOS.md` | Content |

---

### Task 1: Dev clock override

**Files:**
- Create: `src/dev/clock.ts`
- Modify: `src/app.ts` (Srs construction, save key), `src/save/storage.ts` (`loadSave`/`writeSave` take a key)
- Test: `tests/dev/clock.test.ts`, `tests/save/storage.test.ts`

**Interfaces:**
- Produces: `devClock(search: string, isDev: boolean): { now: () => Date; saveKey: string; fixed: Date | null }`. `SAVE_KEY = 'sidequest-save'`, `DEV_SAVE_KEY = 'sidequest-save-dev'`. `loadSave(read?, key?)`, `writeSave(d, key?)` with `key` defaulting to `SAVE_KEY`.

- [ ] **Step 1: Write the failing tests**

```ts
it('uses the fixed date and the dev save in dev', () => {
  const c = devClock('?now=2026-12-05', true)
  expect(c.now().toISOString().slice(0, 10)).toBe('2026-12-05')
  expect(c.saveKey).toBe('sidequest-save-dev')
})
it.each([['?now=abc', true], ['?now=2026-12-05', false], ['', true]])('falls back to the real clock and save for %s (dev=%s)', (q, dev) => {
  const c = devClock(q, dev)
  expect(c.fixed).toBeNull()
  expect(c.saveKey).toBe('sidequest-save')
  expect(Math.abs(c.now().getTime() - Date.now())).toBeLessThan(1000)
})
```
Plus in `storage.test.ts`: `writeSave(d, 'sidequest-save-dev')` then `loadSave(undefined, 'sidequest-save')` returns the default save (keys don't mix; use the existing fake-indexeddb/idb mocking already in that file).

- [ ] **Step 2: Run** `npx vitest run tests/dev/clock.test.ts tests/save/storage.test.ts` — FAIL (module missing).
- [ ] **Step 3: Implement** `devClock` (accept only `YYYY-MM-DD` that is a real date; `now()` returns that date at 09:00 local time). In `app.ts`, build the clock once from `location.search` and `import.meta.env.DEV`, pass `now` to `Srs.fromJSON(this.save.srs, now)` and `saveKey` to load/write. When `fixed` is set, show `DEV <date>` as a prefix of the HUD status text.
- [ ] **Step 4: Run** the two test files, then `npm test` — PASS.
- [ ] **Step 5: Commit** `feat: dev clock override (?now=) with a separate dev save`

### Task 2: Vault index reader

**Files:**
- Create: `scripts/lib/vault.ts`, `tests/fixtures/vault/.cc/index/manifest.json`, `grammar.000.jsonl`, `vocab.000.jsonl`, `verb.000.jsonl`
- Test: `tests/scripts/vault.test.ts`

**Interfaces:**
- Produces:
```ts
export type VaultStatus = 'new' | 'learning' | 'shaky' | 'known'
export type VaultGrammar = { id: string; path: string; ja: string; jlpt?: string; status: VaultStatus; confidence?: number; en?: string }
export type VaultWord = { id: string; path: string; head: string; reading?: string; jlpt?: string; status: VaultStatus; en?: string }
export type VaultIndex = { grammar: Map<string, VaultGrammar>; words: Map<string, VaultWord> }
export function vaultDir(envFile: Record<string, string>, env: NodeJS.ProcessEnv): string | null
export function loadVault(dir: string): VaultIndex          // throws VaultError
export class VaultError extends Error {}
export function vaultIdOf(path: string): string              // basename without .md
export function headOf(id: string): string                    // 'かける (電話)' → 'かける'
```
- Fixture: 4 grammar records (one each status; one is `Vてもいいです・Vてはいけません (lupa ja kielto)` with `status: shaky`), 4 vocab + 2 verb records including `食べる` (verb, known, reading たべる), `かける (電話)` (verb, learning), `110番` (vocab, reading `110ばん`, new), `地` (vocab, known). Copy the record shape from the real index (fields `path`, `ja`, `jlpt`, `status`, `confidence`, `meaning.en`, `reading`); values are invented.

- [ ] **Step 1: Write the failing tests**
  - `loads grammar, vocab and verb from the fixture` → `grammar.size === 4`, `words.size === 6`, `words.get('食べる')?.status === 'known'`, `words.get('かける (電話)')?.head === 'かける'`.
  - `vaultDir prefers the environment over .env.local and returns null when unset`.
  - `errors clearly when the manifest is missing` → `expect(() => loadVault(tmp)).toThrow(/\.cc\/index\/manifest\.json/)`.
  - `rejects an unknown schemaVersion` → message contains `schemaVersion 2`.
  - `reports a bad JSON line with its shard and line number` → `/grammar\.000\.jsonl:2/`.
  - `rejects a duplicate id within a type, naming both paths`; `allows the same id across grammar and words`.
  - `treats a missing or unknown status as new`.
- [ ] **Step 2: Run** `npx vitest run tests/scripts/vault.test.ts` — FAIL.
- [ ] **Step 3: Implement** with `readFileSync`, zod for each record (unknown fields allowed), manifest `shards.grammar|vocab|verb` lists.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: read the learning vault index (VAULT_DIR)`

### Task 3: Link grammar notes to the vault; vault data in the build

**Files:**
- Modify: `src/content/schema.ts` (GrammarSchema `vault: z.string().min(1).optional()`), `src/content/compiled.ts`, `scripts/lib/pipeline.ts`, `scripts/build-content.ts`, `scripts/validate.ts`, `content/grammar/g-*.yaml` (link the four existing notes where a vault note fits), `content/AUTHORING.md`, `CLAUDE.md`
- Test: `tests/content/pipeline.test.ts`, `tests/scripts/vault.test.ts`

**Interfaces:**
- Consumes: Task 2 `VaultIndex`, `loadVault`, `vaultDir`.
- Produces:
  - `buildContent(root?, makeCtx?, vault?: VaultIndex | null)`; `ContentBuild` gains `vaultLinks: Record<string, string>` (teach id → vault id: `grammar:<gid>` via the note's `vault:`, `word:<base>` via Task 4's matcher) and `vaultOn: boolean`.
  - `CompiledQuest` gains `vaultKnown: string[]` (bases; filled in Task 4, `[]` here).
  - `build-content` writes `public/content/vault-links.json` (`{}` when the vault is off).
  - `scripts/lib/pipeline.ts` exports `loadVaultForBuild(): VaultIndex | null` (reads `.env.local`, prints the skip line when unset, rethrows `VaultError` as a printed error + exit 1).

- [ ] **Step 1: Write the failing tests** (pipeline tests use the existing fake ctx loader and the Task 2 fixture)
  - `a grammar note linked to a missing vault id is an error` → issue `{ level: 'error', message: /vault id "nope" not found/ }`.
  - `vault links are skipped without a vault` → no issue, `vaultOn === false`, `vaultLinks` has no grammar entries.
  - `vaultLinks maps grammar:<id> to the note's vault id`.
- [ ] **Step 2: Run** `npx vitest run tests/content/pipeline.test.ts` — FAIL.
- [ ] **Step 3: Implement.** Link the existing grammar notes to the real vault where a matching vault note exists (search the real index's grammar `ja` field, e.g. `g-tewa-ikenai` → `Vてもいいです・Vてはいけません (lupa ja kielto)`); a note with no fitting vault note stays unlinked. Document `vault:` in `content/AUTHORING.md` and `VAULT_DIR` in `CLAUDE.md` (Commands + Content workflow).
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run validate` (with and without `VAULT_DIR`) — PASS, 0 errors.
- [ ] **Step 5: Commit** `feat: link grammar notes to vault ids, check them in validate`

### Task 4: Vault-known words — furigana and no new card

**Files:**
- Modify: `scripts/lib/vault.ts` (matcher), `scripts/lib/pipeline.ts` (fill `vaultKnown`, word `vaultLinks`), `scripts/validate.ts`, `src/ui/richText.ts`, `src/ui/dialogue.ts`, `src/ui/review.ts`, `src/app.ts`
- Test: `tests/scripts/vault.test.ts`, `tests/ui/richText.test.ts` (create if absent), `tests/app.test.ts`

**Interfaces:**
- Produces:
  - `matchWord(vault: VaultIndex, base: string, baseReading: string | undefined): VaultWord | undefined` — candidates are words whose `head === base`; when the candidate has a `reading`, it must equal `baseReading` after katakana→hiragana; first match wins.
  - `furiganaRule(settings, srs, vaultKnown?: ReadonlySet<string>)` — under `auto`, ruby hidden when `srs.isKnown('word:'+base)` or `vaultKnown.has(base)`.
  - `App.learn` skips `word:<base>` ids whose base is in the current quest's `vaultKnown` (taps too); popups unchanged.
  - `validate` prints per quest: `vault-known teach words: [...]` when non-empty.

- [ ] **Step 1: Write the failing tests**
  - `matchWord matches 食べる by base and reading`, `rejects a same-head word with a different reading`, `matches a sense-tagged title (かける (電話)) by its head`.
  - Pipeline: a fixture quest whose text contains 食べる (known) and 地 has `vaultKnown` containing `食べる`; a `new`/`learning` word is not included.
  - richText: `auto` hides ruby for a vault-known base; `always` still shows it.
  - app: teaching `word:食べる` in a quest with `vaultKnown: ['食べる']` adds no SRS item; `grammar:*` ids still add.
- [ ] **Step 2: Run** the three files — FAIL.
- [ ] **Step 3: Implement.** Only words with `status === 'known'` go into `vaultKnown`; the pipeline uses each content token's `base` and `baseReading ?? dict kana[0] ?? reading`.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — PASS.
- [ ] **Step 5: Commit** `feat: words the vault marks known start without furigana and get no new card`

### Task 5: `vault-suggest` and the MnN theme pool

**Files:**
- Create: `scripts/vault-suggest.ts`, `scripts/lib/suggest.ts`
- Modify: `package.json` (`"vault-suggest": "tsx scripts/vault-suggest.ts"`), `content/SCENARIOS.md` (new section "Everyday themes (from MnN)"), `CLAUDE.md`
- Test: `tests/scripts/suggest.test.ts`

**Interfaces:**
- Consumes: Task 2 `VaultIndex`; Task 3 `buildContent` (to count quest use per linked grammar).
- Produces: `suggestGrammar(vault: VaultIndex, use: Map<string, number> /* vault id → quests using it */, opts: { jlpt: string[]; limit: number }): { id: string; ja: string; status: VaultStatus; confidence?: number; jlpt?: string; linked: boolean; quests: number }[]`

- [ ] **Step 1: Write the failing test** `orders shaky, then learning by confidence ascending, then new at the requested levels; drops known and other levels; respects limit`, plus `marks linked and counts quests`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**; CLI flags `--jlpt N5,N4` (default `N5,N4`), `--limit 20`; prints one line per row (`ja · status · jlpt · linked/unlinked · N quests`) — print `ja`, not the vault id, so no Finnish reaches the terminal summary. Without `VAULT_DIR` it exits 1 with the skip message. Write the SCENARIOS section: a table like the existing ones (Scenario | Language focus | Etiquette point | Type | Level) with at least: invitations (～ませんか／～ましょう), gifts (あげる・もらう・くれる), asking directions, ordering (ご注文は), permission (～てもいいですか), describing symptoms (saved for the health stage), part-time work, giving advice (～たほうがいい), plans and intentions (～つもり). All rows authored fresh; no MnN text.
- [ ] **Step 4: Run** test + `npm run vault-suggest` against the real vault — rows print, no Finnish in the `ja` column.
- [ ] **Step 5: Commit** `feat: vault-suggest and the everyday-themes scenario pool`

### Task 6: `vocab-report` — carry-over and vault coverage

**Files:**
- Create: `scripts/vocab-report.ts`, `scripts/lib/report.ts`
- Modify: `package.json`, `CLAUDE.md`
- Test: `tests/scripts/report.test.ts`

**Interfaces:**
- Consumes: `ContentBuild` (quests, days, `vaultLinks`), optional `VaultIndex`.
- Produces: `carryOver(build: ContentBuild): { day: number; teach: string[]; carried: string[]; ratio: number }[]` — a day's teach id is "carried" when it was taught on any earlier day or appears in any earlier day's node text tokens. `vaultCoverage(build, vault): { linked: { vaultId: string; ja: string; quests: string[] }[]; uncoveredWeak: { ja: string; status: VaultStatus }[] }`.

- [ ] **Step 1: Write the failing tests** with a two-day fixture: `day 2 word taught on day 1 counts as carried; ratio is carried/teach`; `day 1 ratio is 1 by definition (no earlier day)`; `uncoveredWeak lists shaky/learning vault grammar no quest links`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**; CLI prints per day `dayN: X/Y carried (Z%)` and the coverage lists; vault section omitted without `VAULT_DIR`.
- [ ] **Step 4: Run** test + `npm run vocab-report` — PASS, day 1 printed.
- [ ] **Step 5: Commit** `feat: vocab-report with carry-over and vault coverage`

### Task 7: Record practice (wrong answers, hints) in the save

**Files:**
- Modify: `src/engine/runner.ts`, `src/ui/dialogue.ts`, `src/app.ts`, `src/save/storage.ts`
- Test: `tests/engine/runner.test.ts`, `tests/save/storage.test.ts`, `tests/app.test.ts`

**Interfaces:**
- Produces:
  - `RunnerEvent` union gains `{ type: 'practice'; kind: 'wrong' | 'hint'; ids: string[]; questId: string; sentence: RichText; en: string }` — `ids` are the current node's `teachIds`; no event when the node has none. `hint` fires once per hint step taken (`nextHint()`), `wrong` once per missed `submit`/`submitPoint`.
  - `DialogueDeps.onPractice?: (e: Extract<RunnerEvent, { type: 'practice' }>) => void`.
  - `SaveData` gains optional `practice?: Record<string, { wrong: number; hints: number; last: string /* ISO date */; questId: string; sentence: string; en: string }>` and `vaultExport?: { at: string; lapses: Record<string, number> }`. Version stays `1`; both fields are optional in `SaveSchema`.
  - `App` records practice using the Task 1 clock and persists.

- [ ] **Step 1: Write the failing tests**
  - runner: `a wrong typed answer on a node with teach ids emits one practice/wrong event`; `a hint step emits practice/hint`; `a node without teach ids emits none`.
  - storage: `a Stage 1 save without practice fields loads unchanged and is not backed up` (Review Focus 2); `a save with practice round-trips`.
  - app: after one wrong answer in a fixture quest, `save.practice['grammar:g-x'].wrong === 1` and `last` is the dev-clock date.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** `sentence` stores the node text `raw`.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — PASS.
- [ ] **Step 5: Commit** `feat: record wrong answers and hints per teach item`

### Task 8: "Export for vault" in the HUD menu

**Files:**
- Create: `src/save/vaultExport.ts`
- Modify: `src/ui/hud.ts` (menu item, label `学習ノートに書き出す`), `src/app.ts`, `src/content/runtime.ts` (`loadVaultLinks()` → `vault-links.json`, `{}` when missing), `src/ui/styles.css` if needed
- Test: `tests/save/vaultExport.test.ts`, `tests/ui/hud.test.ts`

**Interfaces:**
- Consumes: Task 7 practice log; Task 3 `vault-links.json`; `SrsItem.card.lapses`.
- Produces:
```ts
export type VaultExportItem = { teachId: string; vaultId?: string; kind: 'word' | 'grammar'; label: string; sentence: string; en: string; wrong: number; hints: number; lapses: number }
export type VaultExport = { format: 'sidequest-vault-export'; version: 1; exportedAt: string; since: string | null; items: VaultExportItem[] }
export function buildVaultExport(save: SaveData, links: Record<string, string>, now: Date): { file: VaultExport; next: NonNullable<SaveData['vaultExport']> } | null
```
  An item is included when its practice `last` is after `since` (or there is no `since`), or its card `lapses` exceed `vaultExport.lapses[id] ?? 0`. Returns `null` when nothing qualifies. `wrong`/`hints` are totals; `lapses` is the card's total. File name `sidequest-vault-export-YYYY-MM-DD.json`.

- [ ] **Step 1: Write the failing tests**
  - `includes items practised since the last export, with their vault ids`; `includes a card whose lapses grew`; `excludes items unchanged since the last export`; `returns null when nothing is new` (Review Focus 4); `next.lapses snapshots every card's lapses`.
  - hud: the menu shows `学習ノートに書き出す`; clicking it calls `deps.onExport`; when `onExport` resolves `'empty'` the panel shows `書き出す新しい記録はありません` and nothing is downloaded.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** App: on export, build, trigger a download via a Blob URL anchor, then set `save.vaultExport = next` and persist; on `null` return `'empty'` and change nothing.
- [ ] **Step 4: Run** `npm test && npm run typecheck`; in the browser (dev server, dev clock) make one wrong answer, export, and check the downloaded JSON — PASS.
- [ ] **Step 5: Commit** `feat: export practice for the learning vault from the menu`

### Task 9: `vault-merge`

**Files:**
- Create: `scripts/vault-merge.ts`, `scripts/lib/merge.ts`, `tests/fixtures/vault/Japanese/...` (three small notes: one `status: new`, one `status: known` with `confidence: 3`, one with no `status:` line and CRLF endings), `tests/fixtures/vault-export.json`
- Modify: `package.json`, `CLAUDE.md`
- Test: `tests/scripts/merge.test.ts`

**Interfaces:**
- Consumes: Task 8 `VaultExport` (validate it with zod; reject other `format`/`version`), Task 2 `loadVault` (to find each vault id's `path`).
- Produces: `planMerge(exp: VaultExport, vault: VaultIndex, vaultDir: string, read: (p: string) => string | null): MergeAction[]` and `applyMerge(actions, vaultDir, write)` where
```ts
type MergeAction =
  | { kind: 'mistake-note'; path: string; content: string; recurring: boolean }
  | { kind: 'status'; path: string; from: VaultStatus; to: 'shaky' }
  | { kind: 'confidence'; path: string; from: number; to: number }
  | { kind: 'skip'; path: string; reason: string }
```
  Mistake note path `Japanese/90 Paivakirja/Virheet/<exportedAt date> <vaultId>.md`; if it exists → `skip` ("already merged"). `recurring: true` when any other file in that folder ends with ` <vaultId>.md`. Frontmatter: `type: mistake`, `date`, `topic: "[[<vaultId>]]"`, `cause: sidequest`, `recurring`, `fixed: false`, `created`, `tags: [mistake]`; body sections `## Mitä kirjoitin/sanoin`, `## Oikein` (the sentence and English), `## Miksi meni väärin` (wrong/hint/lapse counts), `## Muistisääntö` (empty), matching her `T Virhe.md`. Status: `new`/`learning` → `shaky`; `shaky` unchanged; `known` → status kept, `confidence` − 1, minimum 1 (no change at 1). Items without `vaultId` are listed as skipped.

- [ ] **Step 1: Write the failing tests**
  - `plans a mistake note and new→shaky for a new note`; `known keeps status and lowers confidence 3→2`; `confidence 1 stays 1`; `a second merge of the same export plans only skips` (idempotent); `an earlier note for the same id sets recurring: true`.
  - `a note without a status line or with CRLF is skipped and left byte-identical after apply` (Review Focus 3).
  - `dry run writes nothing` (spy `write` never called without `--apply`); `applyMerge edits only the status/confidence lines` (diff of before/after is exactly one line).
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** CLI: `npm run vault-merge <file> [--apply]`; prints each action; summary line `N notes, N status, N confidence, N skipped (dry run)`.
- [ ] **Step 4: Run** test; then dry run against a scratch copy of the real vault (`cp -R "$VAULT_DIR" <scratchpad>/vault-copy`, `VAULT_DIR=<copy> npm run vault-merge <export> --apply`) and inspect `git -C <copy> diff` — only the expected lines change.
- [ ] **Step 5: Commit** `feat: vault-merge (dry run by default) for exported practice`

### Task 10: World additions — ramen shop, family restaurant, weekdays

**Files:**
- Modify: `scripts/gen-town-map.ts` (two buildings: letters `R` ラーメン屋 location `ramen`, `F` ファミレス location `famires`; doors on the path network; labels), `public/maps/town.json` (regenerated), `scripts/gen-placeholder-tiles.ts` only if new roof/wall colours are needed (keep the existing tile index contract: append, never renumber), `src/content/schema.ts` (`DaySchema.weekday: z.enum(['月曜日','火曜日','水曜日','木曜日','金曜日','土曜日','日曜日']).optional()`), `src/ui/hud.ts` (`dayLabel(day, time?, weekday?)` → `二日目（火曜日）・朝`), `content/days/day1.yaml` (`weekday: 月曜日`), `content/characters.yaml` (`mama: { name: 母, reading: はは }`)
- Test: `tests/game/map.test.ts`, `tests/ui/hud.test.ts`, `tests/content/schema.test.ts`

**Interfaces:**
- Produces: locations `ramen`, `famires` usable in day slots; `weekday` on `DaySource`/`CompiledDay`; character id `mama`.

- [ ] **Step 1: Write the failing tests** — map: `has ramen and famires doors, each with a path tile below` and `labels them ラーメン屋 and ファミレス`; existing "every door reachable" test still covers them. hud: `dayLabel(2, '朝', '火曜日') === '二日目（火曜日）・朝'`, and without weekday unchanged. schema: an unknown weekday is rejected.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**, `npm run gen-map`; check in the browser that both buildings are reachable on foot and labelled.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — PASS.
- [ ] **Step 5: Commit** `feat: ramen shop, family restaurant, weekday in the HUD, 母`

### Tasks 11–19: Quests

Each quest task has the same steps (Stage 1 Tasks 13–17 pattern). The task text lists only what differs.

**Common files per quest:** `content/quests/dayN/<id>.yaml`, any new `content/grammar/g-*.yaml` (with `vault:` when a vault note fits), `content/reviews/<id>.md`, `tests/content/<id>.test.ts`; the first quest of a day also creates `content/days/dayN.yaml` (with `weekday`) and later quests append their slot.

**Common steps:**
- [ ] **Step 1:** `npm run vault-suggest` and pick the quest's 1–2 grammar points (prefer shaky/learning that fit the scene; record the pick in a YAML comment at the top of the quest).
- [ ] **Step 2: Write the failing test** `tests/content/<id>.test.ts` in the style of `tests/content/day1-office.test.ts`: compiles with 0 errors for `f-m` (and the other profiles unless romance); the listed teach words and grammar are present; each listed branch/flag path reaches `end`; at least one teach word or grammar is carried over from an earlier day (name it).
- [ ] **Step 3: Write the quest YAML** per `content/AUTHORING.md`, Tatoeba/JMdict-sourced where possible, `review: unreviewed`.
- [ ] **Step 4:** `npm run validate` → 0 errors; test passes.
- [ ] **Step 5:** `npm run export-review <id>`, `npm run ai-review <id>`, record every finding under **Decisions**, apply, re-validate, set `review: ai-checked`.
- [ ] **Step 6:** Play it in the browser (dev clock on the right day) from the town to `end`.
- [ ] **Step 7: Commit** `content: <id>`

| Task | Quest | Slot | Must include |
|---|---|---|---|
| 11 | `day2-parcel` (creates `day2.yaml`, `weekday: 火曜日`) | 朝 home | Reading a 不在票 (`style: document`), booking 再配達 with a date/time (typed); 佐藤さん greeting again with a relationship branch from day 1 |
| 12 | `day2-code-review` | 昼 office | 田中先輩's review comments as a document; choosing softened wording (クッション言葉: 恐れ入りますが, もしよろしければ); バグ／レビュー from day 1 |
| 13 | `day2-leaving` | 夕方 office | お先に失礼します / お疲れ様です; choice where ご苦労様 to 山本部長 is the etiquette slip (option `etiquette` note); effect on `yamamoto` |
| 14 | `day2-date-plan` (`profiles: [f-m]`) | 夜 home | LINE (`presentation: line`) with ハルト; ～ませんか, 都合, 空いてる; branches on day 1's romance flag; sets the flags day 3's date reads (`date_place`, `date_time`); appends day 2's review slot |
| 15 | `day3-noise` (creates `day3.yaml`, `weekday: 水曜日`) | 朝 home | 下の階の人 complains; apologise first (申し訳ありません), explain second; 〜ないようにします; wrong order is the etiquette slip |
| 16 | `day3-estimate` | 昼 office | 見積もり／工数, 〜くらいかかりそうです (typed), not saying "no" directly (ちょっと難しいかもしれません) |
| 17 | `day3-ramen` | 昼 ramen | 食券 machine as a document, 大盛り, 硬め／普通 (choices), lunch with 田中先輩 (relationship) |
| 18 | `day3-family-line` | 夕方 home | 家族LINE with 母 (`mama`), いつ帰ってくるの？, 〜しといてね; uchi/soto (母 vs お母さん) note |
| 19 | `day3-date` (`profiles: [f-m]`) | 夜 famires | Reads `day2-date-plan` flags (branch); ordering, お会計は別々で／割り勘; appends day 3's review slot |

Day files end with `{ review: true, location: home, time: 夜 }`. Day 2: parcel, code-review, leaving, date-plan, review. Day 3: noise, estimate, ramen, family-line, date, review.

### Task 20: Closing check

**Files:** none new (fixes only), `README.md`/`CLAUDE.md` status lines.

- [ ] **Step 1:** `npm test && npm run typecheck && npm run validate` with `VAULT_DIR` set and unset — all clean.
- [ ] **Step 2:** `npm run vocab-report` — day 2 and day 3 each ≥ 30% carried; every day 2–3 quest links at least one vault grammar point (fix content if not).
- [ ] **Step 3:** Browser playthrough day 1 → 2 → 3 with `?now=` advanced one day per day; on day 2 due cards from day 1 appear in review and vault-known words show without furigana.
- [ ] **Step 4:** Export → `vault-merge` dry run → `--apply` on a scratch copy; inspect the diff.
- [ ] **Step 5:** Update the Project status in `CLAUDE.md` and `README.md` (Days 1–3, vault link); commit `docs: stage 2 status`.
- [ ] **Step 6:** Real-time check over three days is Anna's (not blocking the branch); note it in the PR.
