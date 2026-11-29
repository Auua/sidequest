# sidequest — Design


## Context / intent

Anna wants to relearn Japanese by playing, not by studying. sidequest is a browser game with a top-down pixel-art look like the Pokémon overworld, in an original art style. It has slice-of-life quests: going to work and fixing software engineering problems, shopping, cooking, and a romance storyline. Everything on screen is natural, real-life Japanese with kanji from the start. When stuck, the player gets a hint in Japanese first, then one in English. The game teaches vocab, grammar points and etiquette along the way. For now there is one player: Anna.

**Player level:** knows the basics but has forgotten much of them. The game must not assume recall. It must not simplify the Japanese either, so the help adapts and the text stays real.

## Goals
- Real Japanese, real kanji, with support you can remove step by step.
- Learning happens inside quests: vocab, grammar and etiquette are taught by the situation, not by a lesson screen.
- Every word and grammar point you meet goes into a spaced-repetition review list.
- Fun first: a story you want to continue (work arcs, romance drama), with choices that have consequences, including etiquette mistakes.

## Non-goals (for now)
- Multiplayer, accounts, a cloud backend, monetisation, or mobile apps.
- A full JLPT curriculum or a test-prep mode.
- Speech recognition and pronunciation grading.

## Anti-goals (a failure even if it works)
- Learning wrong Japanese: unchecked AI text shown as if it were correct.
- Feeling like a textbook or flashcard app wrapped in a game.
- Simplified "textbook" Japanese that wouldn't be heard in real life.
- Recreating Pokémon's actual art, characters, music or maps.

## Approaches considered
- **A. Written ahead, no AI while playing.** Reliable, free, works offline. No free chat, and correct typed answers that aren't on the list get rejected.
- **B. A, plus an optional AI layer. CHOSEN.** Written and checked quests are the backbone, and quests never depend on AI. A swappable AI option, off by default, adds free chat with townspeople and a second opinion on typed answers. It covers the "mix by situation" interaction Anna asked for.
- **C. Quests generated live by AI.** Rejected: Japanese errors a learner can't detect, no reliable progression, and quests that change every time.

## Decided by Anna
- TypeScript, browser app first.
- Slice-of-life scenarios: work and SWE problems, shop, cooking, romance drama.
- All Japanese, kanji from the start. Hints go Japanese first, then English.
- Interaction is **mixed by situation**: choices for story beats, typed Japanese for key phrases being drilled, and optional AI chat for side conversations.
- Content approach **B**.

## Design (my proposals, open to correction)

### Tech stack
- **Vite + TypeScript**, with **Phaser 3** for the overworld (tilemaps, movement, NPCs, interaction triggers) and **Tiled** for drawing the maps.
- **HTML layer over the canvas** for all text (dialogue box, choices, typed input, hint panel, word popups). Reasons: the native `<ruby>` tag handles furigana, Japanese fonts render crisply, text is selectable, and the browser IME handles typing.
- **Language data, built offline into JSON:** JMdict (dictionary), KANJIDIC2 (kanji), Tatoeba (example sentences), and kuromoji.js (splits sentences into words and adds readings, so furigana and tap-to-lookup come from the script automatically).
- **SRS:** `ts-fsrs`.
- **Saves:** IndexedDB via `idb-keyval` or Dexie. No backend.
- **Audio:** Web Speech API with a ja-JP voice for now. VOICEVOX as a later upgrade.
- **Tests:** Vitest for the engine logic (scenario runner, answer matching, SRS, furigana rules).

### Scenario content
- Each quest is a **YAML file** with scenes made of nodes: line (speaker + Japanese), choice, typed-input, branch, set-flag, and teach (the vocab, grammar and etiquette points tagged to that line).
- Each line holds the Japanese text plus a **hint ladder**: (1) simpler Japanese, (2) a reading or grammar note, (3) English. Each step is written out in the file.
- Choice options can carry consequences: a relationship or reputation change, or an etiquette note (for example, answering a manager too casually).
- A typed-input node holds a list of accepted answers. Matching ignores the kana/kanji difference (both get converted to readings with kuromoji) and punctuation.
- **Writing workflow:** quests get written here in Claude Code, which costs nothing beyond Anna's existing setup, starting from the real sources listed above. A `validate` script checks the schema, makes sure every word is found in JMdict, flags words with no reading, and lists which grammar points the quest teaches.

### Learning layer
- Furigana starts **on**. Once a word has reached a set level in SRS, its furigana is hidden (see "Left to the builder" for the exact level). There's also a global toggle.
- Tapping any word opens a popup with its reading, meaning, JMdict entry and a link to the related grammar note, and adds it to review.
- **Review** happens in the game world (for example, at home in the evening), using cards built from the sentences where you met each word.
- Grammar and etiquette notes are short handwritten entries that quests point to.

### Optional AI layer (stage 2)
- A `LanguageModel` interface with adapters for **Ollama** (local, a Qwen model) and one free hosted tier (**Gemini** through Google AI Studio). Settings choose the adapter and hold the key. Off by default.
- **Uses:** (1) free chat with a townsperson, given that character's persona and your current vocab; (2) a second opinion on a typed answer that isn't on the accepted list.
- AI output is always **labeled as unchecked** and never enters SRS automatically.

### First slice: "One day" (my proposal)
A single day in a small town, which exercises every system:
1. **Morning, apartment:** neighbour greeting, gomi (rubbish) etiquette. Choices.
2. **Konbini:** bag, heating food up, point card. Typed polite answers.
3. **Office:** stand-up meeting and a bug fix with a senpai. Basic keigo, IT loanwords, and reading a short Japanese error report. Mixed.
4. **Supermarket and cooking at home:** buying ingredients, following a recipe with counters and the te-form. Choices and typing.
5. **Evening:** a LINE-style message exchange with the love interest. The romance hook and casual speech. Choices with relationship flags.
6. **Bedtime review:** an SRS session over the day's words.

## Decided by Anna after the review
- **Checking the Japanese: start from real sources, then cross-check with AI, then a person later.**
  - Drafts start from real Japanese wherever possible: Tatoeba sentences (CC-BY 2.0 FR, so they can go in the game with attribution), JMdict example sentences, and lookups in Weblio for usage and nuance.
  - Web novels (Syosetu, Kakuyomu) are a **style reference only**, for natural casual and romance dialogue. They're copyrighted, so lines are written fresh and not copied. Weblio is also checked by hand and not scraped, because its terms forbid scraping.
  - A second model reviews each quest for naturalness, politeness level and whether the etiquette notes are accurate. Each line records where it came from (`source: tatoeba:<id> | authored`).
  - Each quest carries `review: unreviewed | ai-checked | human-reviewed`. The game shows that status quietly in the quest log.
  - `npm run export-review` writes a readable sheet of all lines (Japanese, hints, English, notes) for a human reviewer later.
- **Time: the story moves on each session, and finished days can be replayed.** Each session plays the next in-game day on the main save, and choices carry over. Any finished day can be replayed from the day log as a **sandbox episode** to try other choices. A replay never changes the main story, but words reviewed during it still update review progress, because review runs on real time. Bedtime review shows what's due in real time; if nothing is due, it gives a light recap of today's words.

## Added 2026-11-29: player profile, family, health
- **Player profile (Anna):** at a new game the player picks their own gender (女性／男性) and their partner's (男性／女性), which gives four profiles: `f-m`, `f-f`, `m-f`, `m-m`. **Anna's first is `f-m`**, a female player dating a man. Romance quests are written for one profile at a time. Unwritten profiles show 準備中 ("coming soon") and that slot is skipped.
- **How it's built (my proposal):** quests stay single files. A line can carry `variants` keyed by `when: { player?, partner? }`, and the build compiles one version per profile, so furigana, dictionary and review checks run on each version. Gender changes real Japanese: casual first person (私／あたし／僕／俺), how others address you (〜ちゃん／〜くん), and the partner's speech style.
- **Characters by id** in `content/characters.yaml`. The love interest is `partner`: **ハルト** (male) or **ユイ** (female), both easy to rename. This replaces the earlier ユキ placeholder.
- **Player name (my proposal):** typed in kana at the new-game screen and written as `{player}` in lines, because family and friends need something to call you.
- **New arcs (Anna):** extended family (cousins, grandparents, family events) and health and accidents (a sore knee → the doctor, body parts, symptoms). See `content/SCENARIOS.md`.
- **New interaction, `point` (my proposal):** a body diagram. The doctor asks 「どこが痛いですか？」 ("Where does it hurt?") and you click 右膝 (right knee). It uses the same hint ladder and reveal rule as typed answers. The figure faces you, as on a Japanese 問診票 (intake form), so the character's right side is on your left.

## Calls I made after the review (open to correction)
- **What goes into review:** only the words and grammar a quest explicitly tags with `teach`, plus any word Anna taps. Particles and the like don't go in automatically.
- **Devices:** desktop browser with a keyboard first (arrow keys or WASD, Enter, the OS Japanese input). Clicking a word does what tapping does. Touch and phone layouts are out for now.
- **Where it runs:** on Anna's machine (`npm run dev` or a local static build), with no hosting. Dictionary data is still split into one small JSON file per quest at build time, so hosting stays possible later. If it's ever hosted, it'll need JMdict and Tatoeba attribution.

## Left to the builder
- Folder layout, the exact YAML schema, the state management approach, and the build steps that turn the dictionary data into JSON.
- Placeholder pixel art (a free CC0 tileset such as Kenney's is fine to begin with) and the font choice (Noto Sans JP or a pixel-style Japanese font such as DotGothic16).
- The exact SRS threshold for hiding furigana.

## Next step
After approval: save this doc to `docs/superpowers/specs/2026-11-29-sidequest-design.md`, update CLAUDE.md with the stack, commit, then invoke **superpowers:writing-plans** to write the implementation plan, starting with the engine and the "One day" slice. The AI layer gets its own later plan.
