# Review: day80-yamaguchi-wind

prompt: content/REVIEWING.md · input: review/day80-yamaguchi-wind.md

No Gemini in Build 12: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored (Tatoeba 10565253 暖房をつけたまま出かけてしまった, 102817 and 9392880 are the examples in g-mama; 山口さん's 干したまま出かけちゃって is modelled on the first but not copied).
- Grammar: g-mama (new, vault "～まま・～のまま (muuttumaton tila)") in yama_why (干したまま, スリッパのまま), yama_pot (置いたまま), yama_sock (見つからないまま), mess (こぼれたまま), close (開けたまま). Review: g-ukemi-mono (洗濯物が風に飛ばされた, 植木鉢も風に落とされた); あった (g-atta, taught this morning) is drilled in sock_q as ありました but not re-linked (an input node).
- Canon used: 山口さん lives on the floor below (balcony, day 21), polite and warm (day 49); this morning's scarf (day80-lost-property) is one of the `own` options. The news today warns about laundry in the 春一番.
- Etiquette: the spilt soil on the shared path; leaving it for the management company is the slip (hedged: management often cleans only on set days). After the slip only the two cleaning options remain.
- R15: 大丈夫ですか is a natural first reply to her mess, so it branches to yama_ok (she accepts help) and rejoins.
- Pins: 土 1445270/1 with reading つち (kuromoji read ど, Saturday), 風 read かぜ (it read ふう in 風に), 助かる 1344380/3, かご 1590200, 片方 1511810/2, 干す/1, こぼれる 1557650/1, 倒れる/1, 折れる/1; 洗濯物 merged.
- Probe (real JMdict, 82 answers): help_q 42, sock_q 40, all as intended. Not credited on purpose: casual 手伝おうか to a neighbour she speaks politely with, 大変ですね alone, いました (people/animals), ありません.
- validate warnings kept: せる (手伝わせて, お邪魔させて: tokenizer artefact).

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
