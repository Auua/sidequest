# Review: day42-cut-finger

prompt: content/REVIEWING.md · input: review/day42-cut-finger.md

No Gemini in Build 6 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent G), 2026-12-23. All lines `source: authored`; the grammar notes' examples are Tatoeba sentences (g-noni: 183249, 150080, 101878; g-kana: 74690, 79096, 85498). 読み in the export read line by line; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sun 10 Jan, home 夕方, all profiles (B C T). A cut finger while making a stir-fry; no plasters left; 佐藤さん arrives with the leftover お汁粉 promised in day42-oshiruko, looks at the cut and gives her plasters. First aid as commonly advised (rinse, press firmly with clean gauze, raise above the heart, see a doctor if it won't stop).
- Grammar: new target g-noni (vault "普通形のに (vaikka, pettymys)"): cut (気をつけていたのに、…切ってしまった), empty (使ったのに、…忘れていた), and in what_q's accepts. Ruling 5: g-kana (vault "普通形かな (itselle esitetty pohdinta)") is taught here for all profiles (search 絆創膏、どこにあったかな; where: both options end in かな; after 作れるかな), besides the f-m day42-short-replies. Review: g-ta-hou-ga-ii (advice, sato_back; the outline's review point), g-te-shimau (cut), g-sa-meishi (dinner 甘さ).
- Body map: one point node (left hand, `hand-l`; the test checks `hand-r` is rejected).
- Branch (R15): what_q — a bare downplay (大丈夫です／何でもないです／平気です) → sato_insist (血が出ているじゃない), then rejoins at point.
- Etiquette slip (ask): asking the older neighbour to go out to the drugstore for a small cut; hedged note. Both good options lend +1 sato.
- Pins: 止まる 1310620 s2 (the first lookup picked 止血, fixed), 滑る s2 (to slip), まな板 s1, 人差し指 s1, 押さえる s1, 貼る s1, 傷 s1, 深い s1, 切らす s1 (options only). 十分 read じゅっぷん (the only 十分 left in the quest; ask_again rewritten to avoid じゅうぶん).
- Probes (real JMdict, /tmp/sidequest-day42-cut-finger, not committed): 43 probes on what_q; first run 39/43 (missed 〜てしまったんです, 料理していて、, a trailing 〜てしまって), all added; final 43/43. Plain casual 包丁で切っちゃった is rejected (to the older neighbour); 切りました alone was then added (her finger is already the topic).
- Length: 22 nodes; 23 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
