# sidequest Stage 1 (Engine + "One day" slice) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable browser game: walk a pixel town and play Day 1. The day has five quests written in YAML, all in real Japanese with furigana, a hint ladder, tap-to-lookup words and choices with consequences. It ends with a bedtime spaced-repetition review, and finished days can be replayed as sandbox episodes.

**Architecture:** Quest YAML gets compiled **at build time** (Node). The compiler tokenizes everything with kuromoji, applies reading overrides, splits furigana, attaches JMdict and KANJIDIC entries, and writes JSON to `public/content/`. The browser never runs kuromoji. A pure-TS engine (`QuestRunner`, story/day state, SRS) is driven by an HTML/DOM text layer laid over a Phaser 3 overworld. The two halves talk through a small typed event bus. Saves go to IndexedDB.

**Tech Stack:** Node 24, npm, Vite, TypeScript (strict), Phaser 3 (`phaser@^3`), Vitest (+ jsdom, fake-indexeddb), zod, yaml, kuromoji (+ @types/kuromoji), wanakana, ts-fsrs, idb-keyval, tsx, @fontsource/noto-sans-jp, @fontsource/dotgothic16.

**Spec:** `docs/superpowers/specs/2026-11-29-sidequest-design.md`

## Global Constraints

- All on-screen game content is Japanese with kanji. English appears only as the last step of the hint ladder (`hints.en`), the English half of an etiquette note, and the review-card answer.
- Hint ladder order is fixed: (1) `hints.ja` simpler Japanese → (2) `hints.note` reading or grammar note → (3) `hints.en` English.
- Furigana mode is `'auto' | 'always' | 'never'`, default `'auto'`. In auto, a word's furigana is hidden once its SRS card has `state === State.Review && stability >= 21` (the builder's call, per the spec).
- Only words and grammar listed in a node's `teach`, plus words the player taps, enter SRS. Particles and auxiliaries never enter automatically.
- Every quest has `review: unreviewed | ai-checked | human-reviewed`, and every line has `source: authored | tatoeba:<id>`.
- Never copy web-novel text, and never scrape Weblio (manual lookups only). Tatoeba text used verbatim must match `data/raw/jpn_sentences.tsv`.
- The AI layer is out of scope for this plan. No runtime network calls except fetching the game's own `/content/*` and `/maps/*`.
- **Player profile** = player gender × partner gender: `'f-m' | 'f-f' | 'm-f' | 'm-m'` (`Profile` in `src/content/schema.ts`). Anna's first profile is **`f-m`** (female player dating a man). Quests declare `profiles` (default: all four), and a line can carry `variants` keyed by `when: { player?, partner? }`. The player's kana name appears in text as `{player}`, never in `accept`.
- Desktop and keyboard first: arrows or WASD to move, Enter/Space to interact or advance, 1–9 to choose, H for a hint, Q for the quest log, Esc to close. Clicking a word = tapping it.
- Runs locally only (`npm run dev`). Raw data in `data/raw/` and the generated `public/content/` and `review/` are gitignored.
- Original art only. Placeholder tiles are Kenney "Tiny Town" (CC0) in `public/assets/tiny-town/`. Credit JMdict/KANJIDIC (EDRDG, CC-BY-SA 4.0), Tatoeba (CC-BY 2.0 FR) and Kenney in `CREDITS.md`.
- Fonts: Noto Sans JP for dialogue and furigana, DotGothic16 for HUD labels.

## Review Focus

1. **The IME Enter key.** Pressing Enter to confirm a kana→kanji conversion must not submit the typed answer. Covered by a test in Task 9.
2. **kuromoji picking the wrong reading** (for example 今日, 何, 一日). A quest-level `readings` override must fix the furigana and answer matching without any code change, including when the word spans several kuromoji tokens. The review export must show readings so a reviewer can catch mistakes. Covered by tests in Tasks 2 and 4.
3. **Getting stuck on a typed answer.** Repeated wrong answers climb the hint ladder. One more miss after the English hint reveals the model answer, and the player can then continue. Covered by a test in Task 5.
4. **Closing or reloading mid-quest.** Story state commits only when a quest ends, so the quest restarts cleanly. SRS items added or graded before the reload survive. Covered by a test in Task 12.
5. **Sandbox replay leaking.** Replaying a finished day must not change the main save's flags, relationships, day or completed quests. SRS changes made during a replay do persist. Covered by a test in Task 6.

---

## File structure

```
scripts/        fetch-data.ts  build-content.ts  validate.ts  export-review.ts  gen-town-map.ts
src/content/    schema.ts (zod YAML schema + source types)  compiled.ts (compiled/runtime types)
                compiler.ts (YAML → compiled, node-only)  issues.ts (validation)  runtime.ts (browser fetch)
src/lang/       tokenizer.ts (kuromoji, node-only)  ruby.ts  normalize.ts  dict.ts (JMdict/KANJIDIC index, node-only)
src/engine/     runner.ts  story.ts
src/srs/        srs.ts
src/save/       storage.ts
src/ui/         richText.ts  wordPopup.ts  dialogue.ts  review.ts  hud.ts  tts.ts  styles.css
src/game/       bus.ts  grid.ts  TownScene.ts  createGame.ts
src/app.ts  src/main.ts  index.html
content/        quests/day1/*.yaml  days/day1.yaml  grammar/*.yaml  AUTHORING.md  REVIEWING.md  reviews/
tests/          mirrors src/ ; tests/fixtures/ ; tests/helpers/compile.ts
```

---

### Task 1: Scaffold + quest source schema

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/main.ts`, `.gitignore`, `CREDITS.md`, `src/content/schema.ts`
- Modify: `CLAUDE.md` (add a Commands section)
- Test: `tests/content/schema.test.ts`

**Interfaces:**
- Produces (in `src/content/schema.ts`): zod schemas plus inferred types `QuestSource`, `NodeSource`, `HintsSource`, `EffectsSource`, `ConditionSource`, `DaySource`, `GrammarSource`, and `parseQuestYaml(text: string): QuestSource` (throws `Error` with zod issue paths in the message), `parseDayYaml`, `parseGrammarYaml`.

The YAML shape is fixed here, and later tasks depend on it:

```yaml
id: day1-konbini            # /^[a-z0-9-]+$/
title: コンビニで
review: unreviewed          # unreviewed | ai-checked | human-reviewed
presentation: dialogue      # dialogue | phone   (default dialogue)
readings: { 今日: きょう }   # optional surface→hiragana overrides
start: greet
nodes:
  greet:
    type: line              # line | choice | input | branch | end
    speaker: 店員            # optional
    style: speech           # speech | document (default speech)
    text: いらっしゃいませ。
    source: authored        # authored | tatoeba:<digits>
    hints: { ja: …, note: …, en: … }      # all three required on line/choice/input
    teach: { words: [いらっしゃる], grammar: [] }   # optional
    effects: { flags: { k: true }, relationships: { tanaka: 1 } }  # optional; relationships are deltas
    next: bag
  bag:  { type: input, text: 袋はご利用ですか？, source: authored, hints: {…}, accept: [大丈夫です, いいえ、大丈夫です], next: heat }
  pick: { type: choice, text: …, source: authored, hints: {…},
          options: [ { text: お疲れ様です。, en: "Good work today.", next: a, effects: {…},
                       etiquette: { ja: …, en: … } } ] }   # option.text needs no source; en/effects/etiquette optional
  gate: { type: branch, if: { flag: bought_pudding, equals: true }, then: x, else: y }
        # or if: { relationship: partner, gte: 1 }
  done: { type: end }
```
Day: `{ day: 1, title: 一日目, slots: [ { quest: day1-morning, location: home, time: 朝 }, …, { review: true, location: home, time: 夜 } ] }`, where `time ∈ 朝|昼|夕方|夜`.
Grammar: `{ id: g-masen-ka, title: …, pattern: 〜ませんか, ja: …, en: …, examples: [ { ja: …, en: … } ] }`.

- [ ] **Step 1: Scaffold.** Run `npm create vite@latest . -- --template vanilla-ts` (keep the existing files), then install the deps from the Tech Stack line (`phaser@^3 zod yaml wanakana ts-fsrs idb-keyval @fontsource/noto-sans-jp @fontsource/dotgothic16` as deps; `vitest jsdom fake-indexeddb kuromoji @types/kuromoji tsx typescript` as devDeps). Add these scripts: `dev` (with `predev: npm run content`), `build` (`npm run content && tsc --noEmit && vite build`), `test` (`vitest run`), `typecheck`, `content`, `validate`, `export-review`, `fetch-data`, `gen-map` (each `tsx scripts/<name>.ts`). The `.gitignore` covers `node_modules dist data/raw public/content review`. Write `CREDITS.md` per the Global Constraints.
- [ ] **Step 2: Write the failing tests** in `tests/content/schema.test.ts`:
  - `parses the konbini example` (the YAML above, with minimal hints filled in) → `q.nodes.bag.type === 'input'`, `q.presentation === 'dialogue'` (default), `q.nodes.greet.style === 'speech'` (default).
  - `rejects a line without hints.en` → throws, and the message contains `nodes.greet.hints.en`.
  - `rejects source "tatoeba:abc"` → throws.
  - `rejects review: "done"` → throws.
  - `parses a day with a review slot` → `d.slots[1].review === true`.
- [ ] **Step 3: Run** `npx vitest run tests/content/schema.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 4: Implement `src/content/schema.ts`** using a zod discriminated union on `type`.
- [ ] **Step 5: Run** `npm test && npm run typecheck`. Expected: PASS. `npx vite` serves a page titled "sidequest".
- [ ] **Step 6: Update CLAUDE.md** with the commands (`npm run dev`, `npm test`, a single test: `npx vitest run <file> -t "<name>"`, `npm run validate`, `npm run content`, `npm run fetch-data`). Commit: `feat: scaffold project and quest schema`.

> **Task 1 status: done.** `src/content/schema.ts` is the source of truth over the YAML sketch above. It also has `profiles`, node `variants`, `point` nodes (`map: body-front|body-back`, `accept` = `BODY_REGIONS` ids such as `knee-r`), `{player}` banned in `accept`, and `parseCharactersYaml` (`characters: {id: {name, reading?}}` plus `partner: {male, female}`).

### Task 2: Text pipeline (tokenizer, readings override, ruby split, answer normalization)

**Files:**
- Create: `src/lang/tokenizer.ts` (node-only), `src/lang/ruby.ts`, `src/lang/normalize.ts`, `src/content/compiled.ts`
- Test: `tests/lang/tokenizer.test.ts`, `tests/lang/ruby.test.ts`, `tests/lang/normalize.test.ts`

**Interfaces:**
- Produces (in `src/content/compiled.ts`):
  ```ts
  type RubySeg = { text: string; rt?: string }
  type Token = { surface: string; reading: string /* hiragana */; base: string; pos: string; posDetail: string; content: boolean; ruby: RubySeg[]; dictId?: string }
  type RichText = { raw: string; tokens: Token[] }
  ```
  `content` is false when `pos ∈ {助詞, 助動詞, 記号}`.
- `getTokenizer(): Promise<Tokenizer>` (cached; dicPath `node_modules/kuromoji/dict`); `tokenize(t: Tokenizer, text: string, overrides?: Record<string,string>): Token[]`.
- `splitRuby(surface: string, reading: string): RubySeg[]`
- `normalizeAnswer(s: string): string`; `type AcceptedAnswer = { raw: string; norm: string; readingNorm: string }`; `matchAnswer(input: string, accepted: AcceptedAnswer[]): boolean`

- [ ] **Step 1: Write the failing tests.**
  - ruby: `splitRuby('食べ','たべ')` → `[{text:'食',rt:'た'},{text:'べ'}]`; `('お弁当','おべんとう')` → `[{text:'お'},{text:'弁当',rt:'べんとう'}]`; `('取り消し','とりけし')` → `[{text:'取',rt:'と'},{text:'り'},{text:'消',rt:'け'},{text:'し'}]`; `('大丈夫','だいじょうぶ')` → `[{text:'大丈夫',rt:'だいじょうぶ'}]`; `('コーヒー','こーひー')` → `[{text:'コーヒー'}]`; mismatch `('食べ','のみ')` → `[{text:'食べ',rt:'のみ'}]`.
  - normalize: `'いいえ、大丈夫です。'` → `'いいえ大丈夫です'`; `'　大丈夫です！ '` → `'大丈夫です'`; `'イイエ'` → `'いいえ'`; `'iie'` → `'いいえ'`; `'コーヒー'` → `'こーひー'` (ー is kept).
  - match: with accepted `{raw:'大丈夫です', norm:'大丈夫です', readingNorm:'だいじょうぶです'}`, these are true: `'だいじょうぶです'`, `'大丈夫です。'`, `'daijoubudesu'`. `'大丈夫'` is false.
  - tokenizer: `tokenize(t,'袋はご利用ですか')` surfaces → `['袋','は','ご','利用','です','か']`, readings → `['ふくろ','は','ご','りよう','です','か']`, `content` → `[true,false,true,true,false,false]`. `tokenize(t,'食べます')[0]` → `{surface:'食べ', base:'食べる', reading:'たべ', ruby:[{text:'食',rt:'た'},{text:'べ'}]}`.
  - **(Review Focus 2)** `override applies to a single token`: `tokenize(t,'今日は', {今日:'こんにち'})[0].reading === 'こんにち'`. `override merges multiple tokens`: pick a surface kuromoji splits in two (assert the split first without the override, e.g. `'一日中'`), then with `{一日中:'いちにちじゅう'}` there is a single token with that surface, that reading, `base === surface` and `content: true`.
- [ ] **Step 2: Run** `npx vitest run tests/lang`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `splitRuby`: if the surface has no kanji (`/[㐀-䶿一-鿿々]/`), return `[{text}]`. Otherwise split the surface into alternating kanji and non-kanji runs, and build a regex where each kanji run → `(.+?)` and each kana run → the escaped `toHiragana(run)`, anchored `^…$`. Match it against the reading. On a match, kanji runs get `rt` from their groups. On no match, return `[{text: surface, rt: reading}]`.
  - `normalizeAnswer`: NFKC → `toLowerCase` → `wanakana.toHiragana` → strip `/[\s。、，,．.！!？?「」『』…~〜・]/g`.
  - `tokenize`: map kuromoji tokens (when `reading` is missing or `'*'`, use `toHiragana(surface)`). Then apply overrides by greedy left-to-right merging of consecutive tokens whose concatenated surface equals an override key.
- [ ] **Step 4: Run** `npx vitest run tests/lang`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: tokenizer, ruby split, answer normalization`.

### Task 3: Language data fetch + dictionary index

**Files:**
- Create: `scripts/fetch-data.ts`, `src/lang/dict.ts`
- Test: `tests/lang/dict.test.ts`, `tests/fixtures/jmdict-mini.json`, `tests/fixtures/kanjidic-mini.json`

**Interfaces:**
- Produces (in `src/content/compiled.ts`): `type DictEntry = { id: string; kanji: string[]; kana: string[]; senses: { pos: string[]; gloss: string[] }[]; kanjiInfo: KanjiInfo[] }`, `type KanjiInfo = { literal: string; meanings: string[]; on: string[]; kun: string[]; jlpt?: number }`, `type QuestDict = Record<string, DictEntry>`.
- `src/lang/dict.ts`: `buildDictIndex(jmdict: JmdictJson, kanjidic: KanjidicJson): DictIndex`; `lookup(ix: DictIndex, base: string, reading: string): DictEntry | undefined`; `loadDictIndex(): Promise<DictIndex>` reads `data/raw/jmdict-eng.json` and `data/raw/kanjidic2-en.json`, and throws `"Run npm run fetch-data first"` when they're missing.

- [ ] **Step 1: Write `scripts/fetch-data.ts`.** It reads the latest release of `scriptin/jmdict-simplified` through `https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest`, then downloads the assets whose names match `/^jmdict-eng-\d.*\.json\.zip$/` and `/^kanjidic2-en-.*\.json\.zip$/`. It unzips them with the `unzip` CLI to `data/raw/jmdict-eng.json` and `data/raw/kanjidic2-en.json`. Then it downloads `https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences.tsv.bz2` and decompresses it with `bunzip2` to `data/raw/jpn_sentences.tsv`. Files that already exist are skipped. Run it once: all three files exist.
- [ ] **Step 2: Write the failing tests.** The fixtures are small hand-written files in the jmdict-simplified format (`words[].{id,kanji[{text,common}],kana[{text,common}],sense[{partOfSpeech,gloss[{text}]}]}`; `characters[].{literal,readingMeaning.groups[{readings[{type,value}],meanings[{lang,value}]}],misc.jlptLevel}`), with two entries for the written form 上手 (じょうず common, うわて uncommon) and one each for 食べる and 袋.
  - `lookup(ix,'上手','うわて').kana[0] === 'うわて'` (an exact kana match wins over common).
  - `lookup(ix,'上手','x').kana[0] === 'じょうず'` (common wins when nothing matches exactly).
  - `lookup(ix,'食べる','たべ').senses[0].gloss` contains `'to eat'`. Its `kanjiInfo[0]` is `{literal:'食', on:[…], kun:[…], meanings: contains 'eat'}`.
  - `lookup(ix,'ふくろ','ふくろ')` finds 袋 (indexed by kana too).
  - `lookup(ix,'未知','みち') === undefined`.
- [ ] **Step 3: Run** `npx vitest run tests/lang/dict.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement `src/lang/dict.ts`.** Index `byText: Map<string, word[]>` over every kanji and kana text. Lookup order: (1) a candidate with a kana whose hiragana equals `reading`, (2) the first candidate with any `common`, (3) the first candidate. `kanjiInfo` holds one record per kanji character in `entry.kanji[0]`, taken from the kanjidic `Map`.
- [ ] **Step 5: Run.** Expected: PASS. Commit `feat: fetch language data and dictionary index`.

### Task 4: Content compiler, validation, review export

**Files:**
- Create: `src/content/compiler.ts`, `src/content/issues.ts`, `scripts/build-content.ts`, `scripts/validate.ts`, `scripts/export-review.ts`, `tests/helpers/compile.ts`, `tests/fixtures/quests/*.yaml`, `tests/fixtures/jpn_sentences-mini.tsv`
- Modify: `src/content/compiled.ts`
- Test: `tests/content/compiler.test.ts`, `tests/content/issues.test.ts`, `tests/content/export.test.ts`

**Interfaces:**
- Produces (in `compiled.ts`): `CompiledQuest` mirrors `QuestSource`, but each Japanese string (`text`, `hints.ja`, `hints.note`, `options[].text`, `etiquette.ja`) becomes `RichText`, and `accept` becomes `AcceptedAnswer[]` (`readingNorm` = `normalizeAnswer` of the joined token readings). `hints` becomes `CompiledHints = { ja: RichText; note: RichText; en: string }`, and `etiquette.en` stays a string. Teach ids are pre-expanded per node: `teachIds: string[]` (`word:<base>`, `grammar:<id>`). It also produces `CompiledDay` (= `DaySource`), `CompiledGrammar = Record<string, GrammarSource & { exampleTexts: RichText[] }>`, and `type Issue = { level: 'error' | 'warning'; questId: string; nodeId?: string; message: string }`.
- `compileQuest(src: QuestSource, ctx: CompileCtx): { quest: CompiledQuest; dict: QuestDict; issues: Issue[] }` with `CompileCtx = { tokenizer; dict: DictIndex; tatoeba: Map<string,string>; grammarIds: Set<string> }`.
- `checkDay(day: DaySource, questIds: Set<string>): Issue[]`
- `exportReviewMarkdown(quest: CompiledQuest): string`
- `tests/helpers/compile.ts`: `compileFixture(yaml: string): Promise<CompiledQuest>` (real tokenizer + the fixture dict + the mini tatoeba).
- Output layout: `public/content/quests/<id>/<profile>.json` = `{quest, dict}`, one file per profile in `quest.profiles`, with variants resolved (the first `variants[]` entry whose `when` matches replaces those fields). Also `public/content/days/day<N>.json` (each quest slot gets that quest's `profiles` added), `public/content/grammar.json` and `public/content/characters.json`.
- `compileQuest(src, ctx, profile: Profile)` compiles one profile. `CompileCtx` gains `characters: CharactersSource`.
- `{player}` in Japanese text: split the text on `{player}`, tokenize the pieces separately, and insert the token `{ surface: '{player}', reading: '', base: '{player}', pos: 'player', posDetail: '', content: false, ruby: [] }`.

- [ ] **Step 1: Write the failing tests** (`issues.test.ts` and `compiler.test.ts`). Each listed condition yields exactly one issue with that level, and the message contains the quoted fragment:
  - next/then/else points to a missing node → error `"unknown node"`
  - `start` is missing → error `"unknown node"`
  - no `end` node can be reached from `start` → error `"no reachable end"`
  - unreachable node → warning `"unreachable"`
  - a teach word that isn't the base or surface of any token in the node's text, options or accept → error `"teach word not in text"`
  - unknown grammar id → error `"unknown grammar"`
  - `source: tatoeba:<id>` where the id is missing from the TSV → error `"tatoeba id not found"`; present but with different text (compared after NFKC and trim) → error `"tatoeba text mismatch"`
  - a token with kanji whose reading still contains kanji → error `"no reading"`
  - a content token with no dict entry that isn't a proper noun (`posDetail !== '固有名詞'`) → warning `"not in dictionary"`
  - `checkDay` with an unknown quest id → error `"unknown quest"`
  - The valid fixture yields `[]`. Its compiled `bag.accept[0].readingNorm === 'だいじょうぶです'` and `greet.teachIds` equals `['word:いらっしゃる']`. Its dict contains the entry referenced by the 袋 token's `dictId`.
  - Profiles: a variant field that doesn't fit the node type (`accept` on a line, `options` on an input) → error `"variant field"`. A lowercase-ascii speaker that's neither a character id nor `partner` → error `"unknown character"`. Per-profile issues are prefixed with the profile, e.g. `[f-m]`. Compiling the `date-cafe` fixture for `m-f` uses the male variant text. Its `{player}` token has `pos: 'player'`, and the `、` after it is still tokenized.
  - **(Review Focus 2)** `export.test.ts`: for a fixture line `今日は寒いですね。` with `readings: {今日: こんにち}`, `exportReviewMarkdown` has a row with columns `node | speaker | 日本語 | 読み | hints.ja | note | en | source`. The 読み cell for that node is `こんにちはさむいですね`, so the overridden reading is visible to a reviewer.
- [ ] **Step 2: Run** `npx vitest run tests/content`. Expected: FAIL.
- [ ] **Step 3: Implement the compiler and issues** (find reachability by graph traversal from `start`). Then write the CLIs, and add `"predev": "npm run content"` to package.json:
  - `build-content.ts` compiles `content/quests/**/*.yaml`, `content/days/*.yaml` and `content/grammar/*.yaml` into `public/content/`. It prints the issues and exits 1 on any error.
  - `validate.ts` does the same without writing, and also prints the teach summary per quest (word and grammar ids).
  - `export-review.ts [questId]` writes `review/<id>.md`.
- [ ] **Step 4: Run** `npx vitest run tests/content`. Expected: PASS. Commit `feat: content compiler, validation and review export`.

### Task 5: QuestRunner (pure engine)

**Files:**
- Create: `src/engine/runner.ts`
- Test: `tests/engine/runner.test.ts`, `tests/fixtures/quests/runner.yaml`

**Interfaces:**
- Consumes: `CompiledQuest`, `RichText` (Task 4); `StoryState` type (define it here in `src/engine/story.ts` as a type only: `{ day: number; completedToday: string[]; taughtToday: string[]; flags: Record<string, boolean|number|string>; relationships: Record<string, number>; dayLog: DayLogEntry[] }`, with `DayLogEntry = { day: number; quests: string[]; startSnapshot: { flags; relationships } }`).
- Produces:
  ```ts
  type View =
    | { kind: 'line'; nodeId: string; speaker?: string; style: 'speech'|'document'; text: RichText; hints: CompiledHints }
    | { kind: 'choice'; nodeId: string; speaker?: string; text?: RichText; hints: CompiledHints; options: { text: RichText; en?: string }[] }
    | { kind: 'input'; nodeId: string; speaker?: string; text: RichText; hints: CompiledHints; revealed?: RichText }
    | { kind: 'point'; nodeId: string; speaker?: string; map: 'body-front'|'body-back'; text: RichText; hints: CompiledHints; revealed?: string /* region id */ }
    | { kind: 'feedback'; etiquette: { ja: RichText; en: string } }
    | { kind: 'end' }
  type RunnerEvent = { type: 'teach'; ids: string[]; sentence: RichText; en: string; questId: string }
  class QuestRunner {
    constructor(quest: CompiledQuest, state: StoryState)   // deep-clones state; enters start
    view(): View
    hintLevel(): 0|1|2|3
    requestHint(): 0|1|2|3
    advance(): void        // valid for line, feedback, and input once revealed; throws otherwise
    choose(i: number): void
    submit(text: string): { correct: boolean }
    submitPoint(region: string): { correct: boolean }   // same hint ladder and reveal-after-4 rule as submit
    drainEvents(): RunnerEvent[]
    readonly state: StoryState   // working copy; teach ids are also appended to state.taughtToday (deduped)
  }
  ```
  Branch nodes resolve straight away, and effects apply when a node is entered (for options, when chosen). The hint level resets to 0 on every node.

- [ ] **Step 1: Write the failing tests.**
  - `line → advance → next`.
  - `entering a node with teach emits a teach event with ids, sentence and en`, and `state.taughtToday` holds the ids once even if the node is visited twice.
  - `requestHint climbs 1,2,3 and stays at 3`.
  - `choose applies option effects` (`flags.bought_pudding === true`, `relationships.partner === 1` from 0) and shows `feedback` when the option has `etiquette`, then `advance` moves to the option's `next`. With no etiquette it goes straight to `next`.
  - `branch on flag` and `branch on relationship gte` pick the right target.
  - `submit correct moves on`.
  - **(Review Focus 3)** `four wrong answers`: after misses 1–3, `hintLevel()` is 1, 2, 3. After miss 4, `view().revealed.raw === accept[0].raw` and `advance()` moves on. Typing the revealed answer also moves on.
  - `point node: wrong region climbs hints, accepted region moves on, 4th miss reveals the region id`.
  - `constructor does not mutate the input state` (deepEqual the input before and after).
  - `advance on a choice throws`.
- [ ] **Step 2: Run** `npx vitest run tests/engine/runner.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `QuestRunner`.**
- [ ] **Step 4: Run.** Expected: PASS. Commit `feat: quest runner`.

### Task 6: Story & day progression, sandbox replay

**Files:**
- Modify: `src/engine/story.ts`
- Test: `tests/engine/story.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Slot = CompiledDay['slots'][number]
  newStory(): StoryState                                   // day 1, all empty
  nextSlot(s: StoryState, day: CompiledDay | null, profile: Profile): Slot | null   // the first slot whose quest isn't in completedToday, skipping quest slots whose `profiles` exclude `profile`; a review slot counts as done when completedToday includes '#review'
  completeQuest(s: StoryState, questId: string): StoryState       // pure; appends to completedToday
  endDay(s: StoryState): StoryState    // pushes {day, quests: completedToday, startSnapshot}, day+1, clears completedToday & taughtToday, records the new start snapshot
  startSandbox(s: StoryState, day: number): StoryState  // clone with flags/relationships from that day's startSnapshot, completedToday [], dayLog []
  commitQuestResult(main: StoryState, working: StoryState, questId: string, sandbox: boolean): StoryState
  ```
  The start snapshot of the current day lives as `s.dayStart` (add `dayStart: {flags, relationships}` to `StoryState`).

- [ ] **Step 1: Write the failing tests.**
  - `nextSlot walks the slots in order, then hits the review slot, then null`.
  - `nextSlot skips a quest slot written only for f-m when the profile is m-m`.
  - `nextSlot(s, null, 'f-m') === null` (no file for that day, so the game shows 「つづく…」).
  - `endDay increments day and logs`: `dayLog[0].quests` equals the completed list, and `dayLog[0].startSnapshot` equals the flags at day start, not at day end.
  - **(Review Focus 5)** `sandbox never leaks`: play day 1 (set `flags.a = 1`) → endDay → `startSandbox(main, 1)` → run a working copy that sets `flags.a = 2` and `relationships.partner = 5` → `commitQuestResult(main, working, id, true)` returns a value deep-equal to `main`. Run the same with `sandbox=false` and the result carries the working copy's flags, relationships, completedToday and taughtToday.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: story state, day progression, sandbox replay`.

### Task 7: SRS + save storage

**Files:**
- Create: `src/srs/srs.ts`, `src/save/storage.ts`
- Test: `tests/srs/srs.test.ts`, `tests/save/storage.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type SrsItem = { id: string; kind: 'word'|'grammar'; label: string; reading?: string; meaning: string;
                   example: { questId: string; text: RichText; en: string }; card: Card }
  class Srs {
    constructor(items?: Record<string, SrsItem>, now?: () => Date)
    add(item: Omit<SrsItem,'card'>): boolean   // false if the id already exists
    has(id: string): boolean
    due(now?: Date): SrsItem[]                 // card.due <= now, oldest first
    grade(id: string, rating: Grade): void   // ts-fsrs fsrs().next(card, now, rating)
    isKnown(id: string): boolean               // state === State.Review && stability >= 21
    toJSON(): Record<string, SrsItem>;  static fromJSON(raw: unknown): Srs   // revives Date fields (due, last_review)
  }
  type Settings = { furigana: 'auto'|'always'|'never'; tts: boolean; profile: Profile | null; playerName: string }   // default profile null, playerName ''
  type SaveData = { version: 1; story: StoryState; srs: Record<string, SrsItem>; settings: Settings }
  loadSave(): Promise<SaveData>     // default when empty; unknown version → copy raw to key `sidequest-save-backup-<epochms>`, console.warn, return default
  writeSave(d: SaveData): Promise<void>   // idb-keyval key 'sidequest-save'
  ```
- [ ] **Step 1: Write the failing tests** (`import 'fake-indexeddb/auto'` in the storage test).
  - `add then add again returns false`.
  - `new item is due now`.
  - `grade Good moves due into the future`.
  - `isKnown false for a new card; true for a card with state Review, stability 30` (construct the card directly).
  - `fromJSON(JSON.parse(JSON.stringify(srs)))` gives `due(now)` the same ids, and `card.due instanceof Date`.
  - `loadSave on empty db returns default with furigana 'auto'`.
  - `write → load round-trips`.
  - `version 99 is backed up and default returned` (one key starts with `sidequest-save-backup-`).
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: spaced repetition and save storage`.

### Task 8: Rich text rendering + word popup

**Files:**
- Create: `src/ui/richText.ts`, `src/ui/wordPopup.ts`, `src/ui/styles.css`
- Test: `tests/ui/richText.test.ts` (`// @vitest-environment jsdom`)

**Interfaces:**
- Produces:
  - `renderRichText(rt: RichText, opts: { playerName: string; showRuby: (t: Token) => boolean; onWord?: (t: Token, el: HTMLElement) => void; highlightBase?: string }): HTMLElement` returns `<span class="rt">`. Each token becomes a `<span>`: content tokens get `class="word"` and `data-base`, and kanji segments become `<ruby>text<rt>…</rt></ruby>` when `showRuby(t)` is true, otherwise plain text. The `highlightBase` token gets the `hl` class.
  - `furiganaRule(settings: Settings, srs: Srs): (t: Token) => boolean`: always → true, never → false, auto → `!srs.isKnown('word:' + t.base)`.
  - `showWordPopup(anchor: HTMLElement, token: Token, entry: DictEntry | undefined, grammarLinks: string[], onAdd: () => void): () => void` (returns close). It shows the surface, reading, the first 3 senses, and each kanji's meanings and on/kun readings. Opening it calls `onAdd` once, because a tap adds the word to review.
- [ ] **Step 1: Write the failing tests.**
  - `食べます with showRuby true renders ruby rt "た" and trailing "べ"` (`querySelector('rt').textContent === 'た'`).
  - `showRuby false renders no ruby`.
  - `a {player} token renders the player name in span.player`.
  - `particle は has no .word class and no click`.
  - `clicking a .word calls onWord with that token`.
  - `furiganaRule auto hides a known word` (stub `isKnown`).
  - `popup shows "to eat" and calls onAdd once`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** In the CSS, `rt` uses Noto Sans JP at 0.5em, and the dialogue box sits at the bottom 30% of the viewport. **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: furigana rich text and word popup`.

### Task 9: Dialogue controller (line / choice / input / hints / feedback / phone / document / TTS)

**Files:**
- Create: `src/ui/dialogue.ts`, `src/ui/tts.ts`, `src/ui/bodyMap.ts`, `public/assets/body/body-front.svg`, `public/assets/body/body-back.svg` (original, simple pixel-style figure)
- Test: `tests/ui/dialogue.test.ts` (jsdom)

**Interfaces:**
- Consumes: `QuestRunner`, `View` (Task 5); `renderRichText`, `furiganaRule`, `showWordPopup` (Task 8); `Srs`, `Settings` (Task 7); `QuestDict`, `CompiledGrammar` (Task 4).
- Produces:
  ```ts
  type DialogueDeps = { srs: Srs; settings: Settings; dict: QuestDict; grammar: CompiledGrammar;
                        onTeach: (e: RunnerEvent) => void; onTapWord: (t: Token, sentence: RichText, en: string) => void }
  class DialogueController {
    constructor(root: HTMLElement, deps: DialogueDeps)
    play(runner: QuestRunner, presentation: 'dialogue'|'phone'): Promise<void>  // resolves on 'end'; removes its DOM and listeners
  }
  speak(text: string): void   // speechSynthesis, lang 'ja-JP'; no-op when unavailable
  ```
  Keys: Enter/Space = advance; 1–9 = choose; H = requestHint (shows the ladder up to the current level: ja RichText, note RichText, en text); Esc = close popup. After each runner call, `drainEvents()` gets forwarded to `onTeach`.
  - Point: inline `public/assets/body/<map>.svg`, with one clickable element per region (`data-region`). The figure **faces the viewer**, so the character's right side is on the viewer's left, as on a Japanese 問診票 (clinic intake form). Correct and revealed regions get a label from `REGION_LABELS` (in `src/ui/bodyMap.ts`, e.g. `knee-r → 右膝`, `lower-back → 腰`), with furigana.
  - Input: a text `<input lang="ja">`. Enter submits. A wrong answer shakes and shows the new hint level. A `revealed` answer shows as RichText with a "つぎへ" button.
  - Phone presentation: earlier lines stay as chat bubbles (speaker left, player options right) in a phone-shaped frame.
  - `style: document` renders in a bordered block with `white-space: pre-wrap`.
  - A 🔊 button on each line calls `speak` when `settings.tts` is on.
- [ ] **Step 1: Write the failing tests** (built on `compileFixture` + `QuestRunner`).
  - `renders speaker and text, Enter advances`.
  - `pressing 2 picks option 2 and shows etiquette feedback ja then en after H`.
  - `H three times shows ja, note, en in order`.
  - `typing a correct answer + Enter advances`.
  - **(Review Focus 1)** `Enter during IME composition does not submit`: dispatch `compositionstart`, then `keydown` Enter with `isComposing: true` (also cover `keyCode 229`), and the runner's view is unchanged. After `compositionend` and a normal Enter, the answer is submitted.
  - `teach events reach onTeach`.
  - `point: clicking the knee on the viewer's left of body-front submits "knee-r"`.
  - `every BODY_REGIONS id appears in body-front.svg or body-back.svg, and every id has a REGION_LABELS entry`.
  - `phone presentation keeps previous bubbles` (after 2 lines, 2 `.bubble` elements).
  - `play resolves on end and removes root children`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: dialogue controller`.

### Task 10: Review screen

**Files:**
- Create: `src/ui/review.ts`
- Test: `tests/ui/review.test.ts` (jsdom)

**Interfaces:**
- Produces: `class ReviewScreen { constructor(root: HTMLElement, srs: Srs, settings: Settings, opts: { todayIds: string[]; now?: () => Date }); open(): Promise<{ reviewed: number }> }`.
  - Due cards come first. Each card shows `example.text` with the target word highlighted and **its furigana always hidden**. Space reveals the reading, the meaning and `example.en`, then 1–4 = Again/Hard/Good/Easy → `srs.grade`.
  - With nothing due, it shows a recap list of `todayIds` items (label, reading, meaning) without grading, plus 「おやすみなさい」. Enter closes.
- [ ] **Step 1: Write the failing tests.**
  - `due card hides furigana of the target, reveals on Space, grades on 3 (Good)`, so the item is no longer in `srs.due(now)`.
  - `nothing due shows recap of todayIds and resolves {reviewed: 0}`.
- [ ] **Step 2–4:** Run (FAIL), implement, run (PASS). **Step 5: Commit** `feat: review screen`.

### Task 11: Overworld (grid movement, town map, triggers, bus)

**Files:**
- Create: `src/game/bus.ts`, `src/game/grid.ts`, `src/game/TownScene.ts`, `src/game/createGame.ts`, `scripts/gen-town-map.ts`, `public/maps/town.json` (generated, committed), `public/assets/tiny-town/` (manual download from kenney.nl/assets/tiny-town, CC0)
- Test: `tests/game/grid.test.ts`, `tests/game/map.test.ts`

**Interfaces:**
- Produces:
  - `bus`: typed emitter with `on/off/emit` for the events `{ interact: { location: string }; 'ui-open': void; 'ui-close': void; 'markers': { active: string | null } }`.
  - `stepTarget(pos: {x:number;y:number}, dir: 'up'|'down'|'left'|'right', blocked: (x:number,y:number) => boolean): {x:number;y:number}`.
  - `createGame(parent: HTMLElement): Phaser.Game` (Phaser 3, `pixelArt: true`, 16px tiles scaled ×3, a single `TownScene`).
  - Map contract: Tiled JSON with tile layers `ground` and `buildings` (any non-empty `buildings` tile blocks movement), and an object layer `triggers` with point objects that have the custom property `location` ∈ `home | konbini | office | super`, placed on door tiles. The player starts at the object named `spawn`.
  - `TownScene` moves one tile per keypress or hold (120 ms tween). Enter while standing on or facing a trigger tile emits `interact`. Input ignores everything between `ui-open` and `ui-close`. A bobbing 「！」 shows over the trigger whose location matches `markers.active`.
- [ ] **Step 1: Write the failing tests.**
  - grid: a move into a blocked tile returns the same pos; a move into a free tile returns the neighbour.
  - map (reads `public/maps/town.json`): has layers `ground`, `buildings` and `triggers`; the trigger locations are exactly `{home, konbini, office, super}`; there's a `spawn` object; and every trigger tile is reachable from spawn by BFS over the free tiles (blocked = non-empty `buildings`, but trigger tiles themselves count as free).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement `scripts/gen-town-map.ts`.** It builds the map from an ASCII layout in the script (legend: `.` grass, `#` path, `H`/`K`/`O`/`S` building walls, lowercase `h`/`k`/`o`/`s` door = trigger, `@` spawn), about 30×20 tiles, using Kenney Tiny Town tile indices. Run `npm run gen-map`. Then implement `grid.ts`, `bus.ts`, `TownScene.ts` and `createGame.ts`.
- [ ] **Step 4: Run** `npx vitest run tests/game`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: overworld town with grid movement and triggers`.

### Task 12: App wiring + HUD (day flow, quest log, settings, day-log replay)

**Files:**
- Create: `src/app.ts`, `src/ui/hud.ts`, `src/content/runtime.ts`
- Modify: `src/main.ts`, `index.html`
- Test: `tests/app.test.ts` (jsdom, fake-indexeddb, with the fetch for `/content/*` stubbed from the fixtures)

**Interfaces:**
- Consumes everything above.
- Produces:
  - `runtime.ts`: `loadDay(n: number): Promise<CompiledDay | null>` (a 404 gives null); `loadCharacters(): Promise<CharactersSource>`; `loadQuest(id: string, profile: Profile): Promise<{ quest: CompiledQuest; dict: QuestDict }>`; `loadGrammar(): Promise<CompiledGrammar>`.
  - `class App { constructor(els: { game: HTMLElement; ui: HTMLElement; hud: HTMLElement }); start(): Promise<void>; handleInteract(location: string): Promise<void>; replayDay(day: number): Promise<void> }`.
  - HUD: 「一日目・朝」 style day and time label. Q opens the quest log (each slot shows its title, ✓ when done, and its review status as a small badge 未確認 / AI確認済 / 確認済), the furigana setting (自動/常に/なし), the TTS toggle, and 「日記」, the day-log list with a 「もう一度」 (replay) button per finished day. When `loadDay` returns null, it shows 「つづく…」.
  - **New game:** when `settings.profile === null`, show 「はじめまして」 with a name field (kana or katakana only, `/^[ぁ-んァ-ヶー]{1,8}$/`), 「あなたは？」 女性／男性 and 「恋人は？」 男性／女性. All three can be changed later in settings. Speaker labels resolve as `characters[id].name`, then `partner[gender].name` for `partner`, otherwise the literal label.
  - Flow: `start` loads the save and the day, then sets `markers.active` to `nextSlot().location`. `handleInteract(loc)`: if `loc` matches the next slot, it emits `ui-open`, runs the quest through `DialogueController` (or `ReviewScreen` for a review slot, then `endDay`), commits with `commitQuestResult`, writes the save and emits `ui-close`. `onTeach` adds each word or grammar id to SRS: labels, readings and meanings come from the dict or grammar, and the example is the teach sentence. Then it writes the save. `onTapWord` does the same for tapped words. A wrong location is ignored.
- [ ] **Step 1: Write the failing tests.**
  - `interacting with the next slot plays it and marks it done in the saved story`.
  - `wrong location does nothing`.
  - `first start shows the new-game screen; "Anna" is rejected as a name; choosing ハナ + 女性 + 男性 saves profile f-m and the next quest loads quests/<id>/f-m.json`.
  - **(Review Focus 4)** `reload mid-quest`: start a quest and advance past a teach node, then throw the App away without finishing. A new `App` loaded from the same db has `completedToday` unchanged, the quest restarts from `start`, and the taught item is present in `srs`.
  - `review slot ends the day`: `story.day === 2`, and with `loadDay(2) === null` the HUD shows 「つづく…」.
  - `replayDay(1) plays in sandbox`: the save's flags are unchanged afterwards, and SRS additions from the replay are kept.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement**, with `main.ts` building the three containers and calling `new App(...).start()`. **Step 4: Run** `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: app wiring, HUD, day flow and replay`.

### Task 13: Authoring kit + quest 1 「朝・アパート」

**Files:**
- Create: `content/AUTHORING.md`, `content/REVIEWING.md`, `content/characters.yaml`, `content/days/day1.yaml`, `content/quests/day1/morning.yaml`, `content/grammar/*.yaml` (only those referenced), `content/reviews/day1-morning.md`

**Authoring rules** (these go into `AUTHORING.md`, and Tasks 13–17 follow them):
- Each quest has 12–30 nodes, at least one choice with an `etiquette` consequence, and at least 5 teach words. Every `line`/`choice`/`input` node carries the full hint ladder.
- **Where the Japanese comes from:** first search `data/raw/jpn_sentences.tsv` (`grep`) for sentences that fit the situation and use them verbatim with `source: tatoeba:<id>`. Otherwise write the line fresh (`source: authored`), checking usage by hand in Weblio, JMdict examples and natural dialogue in web novels as style reference. Never copy web-novel text.
- Natural register per speaker: shop staff use 接客敬語, the 部長 and 先輩 at work use the right keigo, neighbours use polite speech, and the love interest uses casual speech.
- Characters live in `content/characters.yaml`: `sato` (佐藤さん), `tanaka` (田中先輩), `yamamoto` (山本部長), and `partner` = **ハルト** (male) / **ユイ** (female). Walk-on roles use literal labels (店員). NPCs address the player as `{player}さん`. Use `variants` wherever gender really changes the Japanese: casual first person, ちゃん／くん, the partner's speech.
- Day 1 needs at least one `branch` that reads a flag set in an earlier quest (for example, the partner's LINE message reacts to something from the konbini or office).
- `REVIEWING.md` is the prompt for the AI cross-check reviewer. For each row of `review/<id>.md`, it checks: Is the Japanese natural for this speaker and situation? Is the politeness level right? Is the reading correct? Is the etiquette note accurate? Do `hints.ja`, `note` and `en` say the same thing? Does each accepted answer list cover the common natural replies? The reviewer reports findings as `node | problem | suggested fix`.

Quest 1 `day1-morning` (location `home`, 朝) covers: greeting 佐藤さん, rubbish-sorting day etiquette (燃えるゴミ/燃えないゴミ, putting it out on the right day), and いってきます／いってらっしゃい. It's mostly choices.
`day1.yaml` lists the slots: morning(home, 朝), konbini(konbini, 朝), office(office, 昼), super(super, 夕方), cooking(home, 夕方), line(home, 夜), review(home, 夜).

- [ ] **Step 1:** Write `AUTHORING.md`, `REVIEWING.md`, `day1.yaml` (temporarily with only the morning and review slots) and `morning.yaml`.
- [ ] **Step 2: Run** `npm run validate`. Expected: 0 errors. Fix every warning or justify it in a YAML comment.
- [ ] **Step 3: AI cross-check.** Run `npm run export-review day1-morning`. Dispatch a fresh reviewer subagent with `content/REVIEWING.md` and `review/day1-morning.md`, and save its findings to `content/reviews/day1-morning.md`. Apply the fixes, re-validate, and set `review: ai-checked`.
- [ ] **Step 4: Play it** with `npm run dev` (via the `run` skill or a browser). Walk to home, finish the quest, check the furigana, word popup and hints, and finish the bedtime review.
- [ ] **Step 5: Commit** `content: authoring kit and day 1 morning quest`.

### Task V: Visual style "D" (added 2026-11-29 after Anna approved mockup D)

Restyle the game to the approved mockup D: B+C soft, high contrast. The brief lives in the SDD workspace (`task-V-brief.md`). It covers design tokens as CSS variables, Zen Maru Gothic for Japanese text, DotGothic16 for labels, a white dialogue card with a thick dark frame and hard offset shadow, a yellow name tag, a speaker avatar, teal pill buttons, the HUD day badge, and placeholder tiles regenerated in D's palette. Contrast: body text at least 7:1, furigana and labels at least 4.5:1. No behaviour changes.

### Tasks 14–17: Remaining Day 1 quests

Each one follows Task 13's steps 1–5 exactly: write → validate with 0 errors → export → AI cross-check saved to `content/reviews/<id>.md` → set `ai-checked` → play in the browser → commit. Each also adds its slot to `day1.yaml`, keeping the order set in Task 13.

- **Task 14 `day1-konbini`** (konbini, 朝): いらっしゃいませ, 袋はご利用ですか, お弁当温めますか, ポイントカードお持ちですか, paying. Mostly **typed polite answers** (at least 3 `input` nodes with several accepted answers each). It sets a flag that a later quest can use (for example `bought_pudding`).
- **Task 15 `day1-office`** (office, 昼): 朝会 with 田中先輩 and 山本部長, reporting progress in keigo (〜しております, 〜いたします), IT loanwords (デプロイ, バグ, レビュー, 本番環境), and a short Japanese error report shown with `style: document` that the player must understand to pick the right fix. A mix of choices and at least 2 inputs. `relationships.tanaka` and `relationships.buchou` change based on politeness.
- **Task 16 `day1-super` + `day1-cooking`** (super, 夕方; home, 夕方): buying ingredients with counters (〜個, 〜本, 〜パック, 〜グラム), then following a recipe shown with `style: document` that uses the te-form chain (切って、炒めて、…). Choices and inputs. These are two quest files.
- **Task 17 `day1-line`** (home, 夜, `presentation: phone`): `profiles: [f-m]` for now (other profiles show 準備中 until written), a LINE-style chat with the partner (ハルト) in casual speech, including at least one `branch` on a flag from Tasks 14–15, setting `relationships.partner`. It closes with a romance hook for a future day. Afterwards, **play the full day end to end**: all 7 slots in order, the bedtime review grades cards, the day ends, 「つづく…」 shows, the 日記 replay of day 1 works and leaves the main save unchanged, and a reload mid-quest restarts that quest. Then run `npm test && npm run typecheck && npm run validate`, all clean.

---

## Execution notes
- Tasks 1–12 are code. Each one's tests pin its interfaces, and they run in order. Tasks 13–17 are content and depend on Task 12.
- If a kuromoji split asserted in Task 2 differs on the installed dictionary, keep the assertion's intent (say, a word that splits into two tokens) and swap in a word that really does split. Don't weaken the override-merge check.
