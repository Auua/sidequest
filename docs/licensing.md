# Licensing review

Status as of 2026-11-29. The game is **personal and local only** for now. Nearly everything below matters only if the game, or files built from it, are ever **shared or hosted**. Even so, the attributions are built in from the start, so that sharing never means going back and fixing things.

## Language data

| Source | Licence | What we do with it | Obligations |
|---|---|---|---|
| **JMdict** (dictionary) via [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) JSON | EDRDG licence, CC BY-SA 4.0 | Build time: look up words and copy the matching entries into `public/content/quests/<id>.json` | Credit EDRDG with a link to the [EDRDG licence](https://www.edrdg.org/edrdg/license.html), on a visible screen (the in-game クレジット page). **Share-alike applies to the dictionary data we redistribute** (the extracted entries), not to the game code. If we ever publish the built JSON, it's CC BY-SA 4.0. |
| **KANJIDIC2** (kanji info) | EDRDG licence, CC BY-SA 4.0 | Same as JMdict | Same as JMdict |
| **Tatoeba** sentences (`jpn_sentences.tsv`) | CC BY 2.0 FR (a few sentences are CC0) | Real example sentences used verbatim in quests, tagged `source: tatoeba:<id>` | Credit Tatoeba. Keep the sentence id on each line, which `source:` already does, so every sentence can be traced back to its page. |
| **mecab-ipadic** (inside kuromoji) | NAIST licence (permissive) | Build time only, never shipped to the browser | Keep the copyright notice if we ever redistribute the dictionary itself. We don't. |

## Reference-only sources (never copied into the game)

| Source | Why it's reference-only | Allowed use |
|---|---|---|
| **Weblio** | Its terms forbid scraping and reproduction, and its content comes from many separately copyrighted dictionaries | Looking things up by hand while writing a line |
| **Web novels** (小説家になろう, カクヨム, …) | Every work is copyrighted by its author | Reading for a feel of natural casual and romance dialogue. Lines are always written fresh, never pasted or lightly edited. |
| **NHK, manga, anime, games** | Copyrighted | Same: inspiration and register only |

## Code libraries (all permissive; checked in `node_modules`)

- **MIT:** phaser, zod, wanakana, ts-fsrs, vite, vitest, tsx, jsdom
- **ISC:** yaml
- **Apache-2.0:** kuromoji, idb-keyval, typescript, fake-indexeddb

None of these restrict a personal project. If we distribute the game, the bundled MIT, ISC and Apache licence texts must come along. The production build keeps licence comments, and `CREDITS.md` lists the libraries.

## Fonts and art

- **Zen Maru Gothic** and **DotGothic16**: SIL Open Font License 1.1. Free to bundle with the game. The fonts can't be sold on their own.
- **Kenney "Tiny Town"** (placeholder tiles): CC0, no obligations. We credit it anyway.
- **Our own art**: must be original. Don't copy Pokémon sprites, tiles, characters, music or maps, and don't trace them.

## AI-generated content

- **Claude (drafting here):** using output we generate ourselves raises no licensing problem for a personal project. Lines are still checked against real sources, because AI text can be wrong.
- **Gemini API free tier** (optional, stage 2; see `docs/ai-gemini.md`): Google doesn't claim ownership of generated output. **The free tier has a data catch.** Under Google's Gemini API terms, prompts and responses on unpaid quota may be used to improve Google's products, and human reviewers may read them. So never send personal data, and nothing sensitive goes into prompts. Users in the EEA, Switzerland or the UK get the paid-tier data terms even on free quota. **Apps made available to EEA, Swiss or UK users** must use the paid service. That doesn't affect a personal local game, but it would matter if the game were ever shared. Check the current terms before relying on any of this.

## Our own project licence

The repository has no `LICENSE` file yet, which means all rights are reserved by default. That's fine while it's private and personal. If it's ever published, MIT is a sensible choice for the code, with content (quests, art) licensed separately, for example under CC BY-SA 4.0, which also fits the JMdict share-alike.
