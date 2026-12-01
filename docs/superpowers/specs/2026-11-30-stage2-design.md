# sidequest Stage 2 — Design: Days 2–3 and the learning vault

Status: draft for Anna's review (2026-11-30). This document absorbs `docs/stage2-days-2-3-draft.md` (main checkout) and adds the vault link. The overall game design stays `docs/superpowers/specs/2026-11-29-sidequest-design.md`.

## Intent

Stage 1 gave one playable day. Stage 2 makes the game something Anna comes back to across real days: two more days of story on the same engine, and a link to her own learning vault (`github.com/Auua/learning-center`, an Obsidian vault built mostly from Minna no Nihongo (MnN)), so the game drills what she is actually studying and the two don't drift apart.

**Why the vault:** Anna already keeps every grammar point, word and kanji she meets there, with her own status (`known · learning · shaky · new`). The game should use that knowledge: pick grammar she finds shaky, stop showing furigana on words she already knows, and let her carry the game's results back into the vault when she chooses to.

## Goals
- Days 2 and 3, so spaced repetition gets tested across real days (cards from day 1 come due on day 2) and flags carry from day to day.
- MnN **themes and grammar** feed the scene pool and the grammar each quest targets. **Not** in chapter order: MnN is a source of ideas, not a syllabus.
- The vault is read at build time (read-only). An export, run only when Anna asks for it, carries mistakes back.

## Non-goals
- Following MnN chapter order, or a "chapter N" progression or quest log.
- Finnish anywhere in the game. Hints stay Japanese → English. (Vault note titles contain Finnish, but they are internal ids and never shown.)
- Automatic two-way sync with the vault, or the game editing the vault on its own.
- The in-game AI layer (free chat, AI second opinion on answers). It moves to a later stage.
- Health content (knee, clinic, body map): saved for a later stage (Anna, 2026-11-30).
- A native-speaker review pass. Quests stay `ai-checked` (Anna, 2026-11-30).

## Anti-goals
- Textbook dialogue: MnN-style simplified exchanges, or scenes that feel like a lesson. MnN gives the *situation* and the *grammar*; the lines are written fresh as natural real-life Japanese.
- Copying MnN text. MnN is copyrighted: its dialogues and example sentences are references only, the same rule as web novels.
- The game needing the vault. Without `VAULT_DIR` it builds, tests and plays exactly as now.
- Personal vault data ending up in a commit of this repo.

## Constraints
- Same engine, content pipeline and review loop as Stage 1: write → `npm run validate` (0 errors) → export-review → `ai-review` (Gemini, spending guard) → decisions → `ai-checked` → play in the browser → commit.
- R15, R22 and the `senses:`/`readings:` rules from `content/AUTHORING.md` still apply.
- Romance is `f-m` only, and there are no other date profiles yet (Anna, 2026-11-30): Stage 2 writes and tests only `f-m`, and builds no placeholder for other profiles.
- *(Answered by Stage 1 practice:)* the plan covers writing all nine quests, not just the tooling. Claude writes them in session following `content/AUTHORING.md`, starting from Tatoeba/JMdict where possible; a quest is done only after the Gemini review, its decisions and `ai-checked`.
- Days 2 and 3 are weekdays (decided).

## Approaches considered

**How the vault reaches the game**
1. **Local folder, `VAULT_DIR` in `.env.local` — CHOSEN (Anna).** The content build reads `$VAULT_DIR/.cc/index/` (the machine index her vault's GitHub workflow already generates). Always as current as her local vault, no network, works for a private repo.
2. Fetch from GitHub into `data/raw/vault/`: another download step, needs sign-in if private, lags behind local edits.
3. Commit a snapshot into this repo: goes stale and copies personal study data into a second repo.

**Which way data flows**
- **A. Read-only — CHOSEN (Anna), with B available on demand.**
- **B. Export file** — Anna runs it when she wants to, never after every session.
- C. Automatic sync — rejected: touches the vault's git history on its own, and the game's FSRS would fight Obsidian/Anki over the same items.

**How MnN shapes content**
- **Themes + grammar as a pool, not an order — CHOSEN (Anna).** Rejected: quests per MnN chapter in sequence (textbook feel, and the anti-goal above).

## Design

### 1. Reading the vault (build time)
- `VAULT_DIR` (absolute path to the vault checkout) in `.env.local` or the environment. Unset → every vault feature is off, with one info line from `validate`.
- Read `$VAULT_DIR/.cc/index/manifest.json`, check `schemaVersion: 1` (anything else → a clear error naming the version), then the `grammar`, `vocab` and `verb` shards it lists (JSON Lines). Words are looked up in `vocab` and `verb` together.
- Fields used — grammar: `path`, `ja`, `jlpt`, `status`, `confidence`, `meaning.en`. Vocab and verb: `path`, `reading`, `jlpt`, `status`, `meaning.en`. A record's **vault id** is the base name of its `path` without `.md` (the name Obsidian links use). Ids are unique **within** a type (checked on the 2026-11-30 index: 850 grammar, 16,555 vocab, 2,328 verb, no duplicates) but not across types (kanji 地 and word 地), so grammar ids and word ids are separate namespaces. A duplicate id within a type is a build error naming both paths.
- The index is the only input: the build never reads the vault's markdown notes, and never reads `60 Lahteet/`.
- Output goes only to `public/content/` (gitignored). Tests use a small fixture index under `tests/fixtures/vault/`, never the real vault.

### 2. Linking game grammar to the vault
- A grammar note (`content/grammar/g-*.yaml`) gets an optional `vault: "<vault id>"`, e.g. `g-tewa-ikenai` → `"Vてもいいです・Vてはいけません (lupa ja kielto)"`. Quests keep teaching game grammar ids as today; the vault link lives on the grammar note, in one place.
- `validate`: with `VAULT_DIR` set, a `vault:` id not in the index is an **error**. Without it, the check is skipped.
- Vault data never changes what the player sees in a grammar note: the game's own `ja`/`en` text stays the note.

### 3. Using the vault while playing
- **Furigana:** under the `自動` setting, a word is shown without furigana if SRS knows it (current rule) **or** the vault marks it `known`. Matching is by base form + reading against vault vocab `path` title and `reading`.
- **Teaching:** a teach word the vault marks `known` gets no new review card; its popup still works. `validate` lists such words as info, so the author can pick a different teach word.
- *(My call:)* the vault marks very few words `known` today (about 10), so this stays a simple exact match with a few tests; most of the vault's value is in `vault-suggest`, the grammar links and the export.
- These are the only runtime uses. `status`/`confidence` from the vault are compiled into the per-quest content files for just the words and grammar that quest uses.

### 4. Choosing grammar and scenes (authoring time)
- `npm run vault-suggest [--jlpt N5,N4] [--limit 20]` prints grammar from the vault, ordered: `shaky`, then `learning` (lower `confidence` first), then `new` at the requested JLPT levels. Each line shows whether a game grammar note already links it and how many quests use it.
- `content/SCENARIOS.md` gets a new section, **"Everyday themes (from MnN)"**: situations such as invitations (～ませんか), giving and receiving gifts (あげる・もらう・くれる), asking directions, ordering (ご注文は), permission (てもいいですか), describing symptoms, part-time work. Each row names the vault grammar it suits. Days take some scenes from the story arcs and some from this pool.
- Each new quest targets one or two vault grammar points (via its grammar notes).

### 5. Coverage report
`npm run vocab-report` (from the draft's 0.3) also lists every linked vault grammar point → the quests and days it appears in, and the vault grammar marked `shaky`/`learning` that no quest uses yet.

### 6. Export for the vault (B, on demand)
- **Recording:** the save keeps, per teach item, the count of wrong typed answers and hints used, with the date of the last one. Review lapses come from the FSRS card (`lapses`).
- **In game:** an "Export for vault" (`ボルト書き出し`, wording to be checked) item in the Q menu downloads `sidequest-vault-export-<date>.json`: every item with a mistake, a lapse or a hint since the last export, with its vault id (when linked), the sentence it was met in, and the counts. The save remembers the last export date. Nothing happens automatically.
- **Merge:** `npm run vault-merge <file>` reads the export and `VAULT_DIR`. By default it is a **dry run** that prints what it would change. With `--apply` it:
  - writes one mistake note per item into `90 Paivakirja/Virheet/`, named `<export date> <vault id>.md`, with the frontmatter of her `T Virhe.md` template (`type: mistake`, `date`, `topic` = the vault id as a link, `cause`, `recurring`, `fixed: false`, `created`, `tags: [mistake]`) and its sections filled with the wrong answer, the correct Japanese sentence and the English meaning. If that file already exists it is skipped (running the same export twice changes nothing); if an earlier note for the same id exists, `recurring: true`;
  - changes the frontmatter `status:` line from `new` or `learning` to `shaky` on linked notes. On notes marked `known`, the status stays `known` and `confidence` drops by 1 (never below 1) instead (Anna, 2026-11-30). It edits only those frontmatter lines.
  It never commits, pushes or deletes anything in the vault.

### 7. World additions (from the draft)
- New town locations and triggers: **ラーメン屋** and **ファミレス**, tiles in style D, same tile index contract; map test updated.
- Weekday names (月曜日…) in the day file, shown in the HUD badge.
- Characters: `mama` (母, family LINE) and walk-on labels (配達員, 下の階の人, 店員); optionally a kohai at work.

### 8. Engine prerequisites (from the draft)
- **Dev clock override** (`?now=2026-12-05`, dev builds only) for SRS due dates and day progression. *(My call:)* while it is set the game uses a separate save key, so it can never change the real save.
- The draft's 0.4 (review card for accept-only teach words) is **dropped**: the R22 validator rule now forbids teach words that are only in accepted answers.

### 9. Day 2 「二日目」(weekday)
| Slot | Quest | Source | Type | Carry-over |
|---|---|---|---|---|
| 朝 home | `day2-parcel`: 不在票, booking redelivery | Home | D T | 佐藤さん again (day 1 relationship) |
| 昼 office | `day2-code-review`: 田中先輩's review comments, softening criticism (クッション言葉) | Work | D C | バグ／レビュー from day 1 |
| 夕方 office | `day2-leaving`: お先に失礼します, お疲れ様です vs ご苦労様 | Work | C | 山本部長 relationship |
| 夜 home | `day2-date-plan`: LINE with ハルト, ～ませんか, 都合, 空いてる (`f-m`) | Romance + MnN invitations | P C | branch on day 1's romance hook |
| 夜 home | review | | | first real due cards from day 1 |

### 10. Day 3 「三日目」(weekday)
| Slot | Quest | Source | Type | Carry-over |
|---|---|---|---|---|
| 朝 home | `day3-noise`: noise complaint from downstairs; apologise first, explain second | Home | C | 申し訳ありません vs day 1 casual slips |
| 昼 office | `day3-estimate`: 見積もり／工数, 〜くらいかかりそうです, not saying "no" directly | Work | C T | keigo from days 1–2 |
| 昼 ramen | `day3-ramen`: lunch with 田中先輩, 食券, 大盛り, 硬め／普通 | Food + MnN ordering | D C | tanaka relationship |
| 夕方 home | `day3-family-line`: 家族LINE with 母, いつ帰ってくるの？, 〜しといてね | Family | P | uchi/soto (母 vs お母さん) |
| 夜 ファミレス | `day3-date`: the date planned on day 2, ordering, お会計は別々で／割り勘 (`f-m`) | Romance + Food | C T | branch on `day2-date-plan` flags |
| 夜 home | review | | | |

Before writing each quest, `vault-suggest` is run and the quest's grammar notes are linked to vault ids; slots can swap in a scene from the MnN theme pool if the suggested grammar fits it better. Each quest's final grammar list is recorded in its YAML.

### 11. Closing check
- Play day 1 → 2 → 3 with the dev clock, and once in real time over three days.
- `npm test && npm run typecheck && npm run validate` clean, with and without `VAULT_DIR`.
- `vocab-report`: at least 30% of day 2–3 teach words carried over or reinforced from any earlier day (day 2 against day 1, day 3 against days 1–2); every day 2–3 quest links at least one vault grammar point.
- One export → `vault-merge` dry run → `--apply` against a scratch copy of the vault.

## Left to the builder
- Module layout for the vault reader and the export, the exact export JSON shape, and how wrong-answer counts sit in the save (with a save migration).
- How vault vocab titles that carry a sense tag (e.g. `かける (電話)`) match JMdict base forms; unmatched words simply get no vault data.
- The menu label for the export.
- Placement of the two new buildings on the map.
