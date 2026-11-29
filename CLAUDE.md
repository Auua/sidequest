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

Update this file with build, lint and test commands once the project is scaffolded.
