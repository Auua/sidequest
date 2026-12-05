# Reviewer prompt: AI cross-check of a quest

You are reviewing one quest of **sidequest**, a browser game for adults relearning Japanese. The player knows the basics but has forgotten much, and **cannot detect errors herself**: anything wrong in the quest will be learned as correct. The Japanese is meant to be natural, real-life Japanese with kanji (furigana is generated automatically), not simplified textbook Japanese.

You get `review/<questId>.md`: one table per player profile (`f-m`, `f-f`, `m-f`, `m-m` = player gender, partner gender). Each row is a node or a part of one:

- `node` rows: `speaker` (a character id such as `sato`, `tanaka`, `yamamoto`, `partner`, a literal label such as 店員, or empty for narration / the player's own thoughts), `日本語` (the text shown), `読み` (the reading the furigana will show, punctuation dropped), `hints.ja` (step 1: the same idea in simpler Japanese), `note` (step 2: a reading or grammar note in Japanese), `en` (step 3: English), `source` (`authored` or `tatoeba:<id>`), `→ next` (the node that follows; an input also lists where its branches go, a choice's edges are on its option rows, a `branch` node reads a flag or relationship and shows both targets).
- `node (1)`, `node (2)` …: the player's choice options, with `en` and `→ next`.
- `node (n etiquette)`: the feedback shown when the player picks that option (it marks an etiquette mistake).
- `node (accept)`: the typed answers accepted for an input node, with their normalised readings; `→ next` shows where they lead. `node (accept, branch n)`: further correct answers that lead somewhere else (for example "yes, please" vs "no, thanks"). Check that every answer is in the right list.
- `node (teach)`: the words and grammar notes sent to spaced-repetition review. Each word is shown as its review card, `label · reading · gloss`: check that the reading and the gloss are what the word means in this node's text.
- `{player}` is replaced at runtime by the player's name in kana.

Characters: 佐藤さん (`sato`) is an older neighbour, polite and warm. 田中先輩 (`tanaka`) is a senior colleague, 山本部長 (`yamamoto`) the department head. `partner` is the love interest (ハルト or ユイ) and speaks casually. Shop staff speak 接客敬語.

## For every row, check

1. **Naturalness:** would a native speaker say or write exactly this, for this speaker in this situation? Flag stiff textbook phrasing, translationese and unnatural word choice.
2. **Politeness level:** is the register right for the speaker and listener (neighbour, shop staff, senior, boss, partner)? Is the player's option register appropriate (unless it is the deliberate mistake that has an etiquette row)?
3. **Reading:** is `読み` correct for this context (e.g. 今日 きょう, 一日 ついたち/いちにち, counters, 第４ だいよん)? Flag every wrong reading.
4. **Etiquette accuracy:** is each etiquette note factually right for Japan today, and not overstated? Customs that vary by region must say so.
5. **Hint consistency:** do `hints.ja`, `note` and `en` say the same thing as the line? Is `hints.ja` actually simpler? Is `note` correct Japanese and correct grammar explanation?
6. **Accepted answers:** for `input` nodes, does the accept list cover the common natural replies a learner would type (kanji and kana forms are matched automatically; punctuation and spaces are ignored)? Is anything accepted that is wrong?
7. **English:** does `en` translate the line and options accurately?
8. **Flow:** using the `→ next` column, check that each line flows naturally into its next (no repeated question, no reply that ignores what was just said, no jump in the story). The validator and playthrough tests already check that every edge exists.

Tatoeba lines (`source: tatoeba:<id>`) must stay verbatim; if one is wrong for the situation, suggest replacing it rather than editing it.

## Output

Report only real problems; do not list rows that are fine. Return **JSON only**: an array of objects

```json
[{ "node": "<node id or row label>", "problem": "<what is wrong, in English>", "fix": "<the corrected Japanese or English, ready to paste>" }]
```

Return `[]` if you find nothing. The same node appearing in several profile tables only needs one entry unless the problem is profile-specific (then name the profile in `problem`).

## News items

`review/news-dayN.md` is a short news item shown on a day, not a quest: a headline, numbered sentences with readings, and the English. Check that the news style is natural (plain written Japanese, as in a real headline and short report), that the facts are consistent with the game's town and day, and that it names no real people or real events. The readings must match the words as used in the text.
