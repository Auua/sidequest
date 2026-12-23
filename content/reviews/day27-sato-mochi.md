# Review: day27-sato-mochi

prompt: content/REVIEWING.md · input: review/day27-sato-mochi.md

No Gemini in Build 4 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-23. All lines `source: authored`. 読み lines in the export read line by line; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sat 26 Dec, home 夕方, all profiles. 佐藤さん at the door with お餅 her relatives pounded that morning; thanks, how she likes them, the safety tip natural for her generation (cut small, eat slowly), freezing the rest. Leaves going away for New Year to day28-sato-away (test checks no 実家／帰省／留守).
- Grammar: no must-teach point. Review: g-jidoushi-tadoushi (片付けて／片付いた, the outline's 片付く／片付ける), g-kute-de (簡単でおいしい, やわらかくて、おいしい), g-te-oku (冷凍しておく), g-ni-suru (お雑煮にする).
- Branch (R15): how_q — never had it／don't know how → how_never (her easy way). bye_q has one direction; plain ありがとう is rejected as too casual for her (the player uses です／ます to her throughout) — the controller may prefer to accept it.
- Pins: お餅 1002700, お雑煮 1001930, 搗く 2097190 (ついた read with base 搗く, not 付く), つきたて 1717770 (merged with base 搗きたて, not つき＋たてる), 片付く s1, 詰まる s2, のど 1600280, 包む s1, 入れ物 s1. 十個 read じゅっこ.
- Etiquette slip (container): keeping her container; hedged note (return it washed, often with something small; お移り in some regions).
- Probes (real JMdict, /tmp/sidequest-day27-sato-mochi, not committed): 49 probes (how_q 31, bye_q 18), 49/49 as intended on the first run.
- Length: 19 nodes; 20 teach words.

## Decisions

(controller's language review)

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid, variant and hint; checked flags and canon.

**Decisions:** none needed. A bare ありがとう to the older neighbour stays rejected (the input asks for a proper thank-you): kept.
