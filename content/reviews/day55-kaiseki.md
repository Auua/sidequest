# Review: day55-kaiseki

prompt: content/REVIEWING.md · input: review/day55-kaiseki.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent F), 2026-12-23. One Tatoeba line, verbatim (rice_haruto: 1071236 さあ、できたての温かいうちに食べてください。, said by ハルト playfully in the staff's polite style; the hints say so). The rest `source: authored`. Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sat 23 Jan, 夜, no-walk slot `ryokan`, `profiles: [f-m]`. Dinner in their room (day55-ryokan: 部屋食 at `dinner_time`, default 十八時半 as in the day-54 mail). Warm and light: his question about her week (the demo), the tempura, the soup lid, 大輔's spring idea (ruling 2: the four-person trip is for later; no date or place given), ハルト glad they came as two.
- Reads `dinner_time` (1800 → knock_18, 1900 → knock_19, 1830 or unset → knock). Sets no flags; partner +1 on spring_choice (every option).
- Grammar: g-tate (vault "Vたて (juuri tehty)"; note created in day55-ryokan, ruling 6): staff_explain (揚げたてをお持ちいたします), tempura (揚げたてですので), why_q's typed answer (揚げたてだから), why_ok, rice_staff (炊きたて), rice_haruto (できたて, Tatoeba).
- Etiquette slip: soup — the lid turned over and stacked (can scratch lacquer; hedged "often called poor manners"); the third, neutral option asks ハルト (his grandma's saying, matching day48-cafe's うちのばあちゃん); soup_again keeps two options.
- Pins/readings: 消える s2 (fire going out), 傷 s2 (scratch), サクサク s1, お吸い物 → 吸い物 1228390, お椀 2858079 (merged), 揚げたて／炊きたて authored glosses (no JMdict entry; merged so the card shows the whole word), できたて merged (1340660), 戻せ base 戻す, すげえ gloss. Readings fixed after the export: この辺 このへん, 二人 ふたり, 来られ こられ, その間 そのあいだ, 一回 いっかい.
- Probes (real JMdict, /tmp/sidequest-day55, not committed): why_q 40 (15 wrong ones: おいしいから, 揚げたから, 熱いから, 焼きたて／炊きたてだから, bare 揚げたて, 揚げたてだからさ, …). First run 38/40 as intended: added the hedges 揚げたてだからかな／かも／じゃないかな. Final 39/40; the miss is the rare kanji spelling 揚げ立てだから (the authored-gloss word has no JMdict kanji form to credit).
- Drinks (地酒／ウーロン茶／ビール) are not tracked; no line later assumes one.
- Length: 26 nodes; 20 teach words on the 1830 path (+1 on the 1800／1900 openers, +3 on the ask-ハルト path).

## Decisions

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
Kept: ハルト's polite 「さあ、できたての温かいうちに食べてください。」 (tatoeba) is him mimicking the staff, as the hint says.
