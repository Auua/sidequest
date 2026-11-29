# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

`sidequest` is a browser game for learning Japanese: a pixel-art top-down town with slice-of-life quests (work and software problems, shopping, cooking, romance). No code exists yet. The approved design is in `docs/superpowers/specs/2026-11-29-sidequest-design.md`, so read it before building anything.

## Planned stack (from the design)

- Vite + TypeScript, Phaser 3 for the overworld, Tiled for maps
- All text (dialogue, furigana via `<ruby>`, typed input, hints) lives in an HTML layer over the canvas, not in Phaser
- Quests are YAML data files with a source and a review status on every line. JMdict, KANJIDIC2, Tatoeba and kuromoji.js are built offline into JSON split per quest
- SRS via `ts-fsrs`, saves in IndexedDB, Vitest for engine logic
- The AI layer (Ollama / Gemini) is optional and comes in stage 2. Quests must never depend on it, and its output is always labeled as unchecked

## Content rules

- Japanese in quests should start from real sources (Tatoeba, JMdict examples). Web novels and Weblio are references only: never copy web-novel text and never scrape Weblio.
- Every quest carries `review: unreviewed | ai-checked | human-reviewed`.

## Commands

- `npm run dev`: Vite dev server on :5173 (Task 4 adds a `predev` hook that runs `npm run content`)
- `npm test`: all Vitest tests. Single test: `npx vitest run tests/content/schema.test.ts -t "parses the konbini example"`
- `npm run typecheck`: `tsc --noEmit` (TypeScript 7)
- `npm run build`: content build, typecheck, then `vite build`
- Content scripts (added in plan Tasks 3–4): `npm run fetch-data`, `npm run validate`, `npm run content`, `npm run export-review <questId>`

The implementation plan is `docs/superpowers/plans/2026-11-29-stage1-engine-one-day.md`. The quest YAML schema is `src/content/schema.ts`, the scenario pool is `content/SCENARIOS.md`, licensing obligations are in `docs/licensing.md`, and the optional Gemini notes are in `docs/ai-gemini.md`.

## Player profiles

A quest is compiled once per profile (`f-m | f-f | m-f | m-m`, meaning player gender then partner gender). Gendered wording goes in node `variants` with `when: { player?, partner? }`, not in copied files. Speakers are character ids from `content/characters.yaml` (`partner` = ハルト or ユイ). The player's kana name is `{player}` and is never allowed in `accept`. Anna plays `f-m`, so romance content is written for that profile first.
