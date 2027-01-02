# Review: day174-rain-gear

prompt: content/REVIEWING.md · input: review/day174-rain-gear.md

No Gemini in Build 25: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: station-shops` 昼 (ruling 7; C T). 28 nodes, 21 teach words. No variants (the player is casual with 藤井さん, polite to the shop; no first person in her options).
- Targets (every profile, no variants, on every path):
  - g-ppoi: open (空気は、もう…すっかり夏っぽい; narration), f_forget (私、忘れっぽいので…; the verb-stem use). Slip path also react_slip (子どもっぽい). New situations vs day73-outfit (clothes for a client / his parents).
  - g-muki: t_coat (自転車通勤向きのレインコート), t_poncho (自転車には、あまり向きではない／お散歩向き), f_coat (自転車向きのほう), t_jo (押し入れ向き). New vs day111-temple (charms, walking courses).
  - g-zu-ni-wa-irarenai: f_zuni (こんなにかわいいと、買わずにはいられません), close (二人とも、のぞかずにはいられなかった; narration). New vs day95-speech-draft (a speech).
- Etiquette: react option 3 (ちょっと子どもっぽくない？) → react_slip → react_again (two kind replies).
- Typed: type_q (除湿剤: one ¥200, a three-pack ¥500). The three-pack / 三つ / 三個 / パックで → p_three (accept); one → p_one, two → p_two, two packs / 六個 → p_six (branches). Probe with the real dictionary (scratch, not committed): 59 inputs, all as intended — incl. kana (さんこぱっくをください, いっこください, ろっこ), digits (3個パックをください, ３個パックで, 1つでいいです, 2パックください, 6個), 三個パック一つ／三個のパックをください／パック1つ, 三個パック２つ, fillers (えっと、とりあえず、). Rejected as intended: はい, どれでも, おすすめは？, 五百円, いりません, 四個ください, ふたパック, じゃあ、それを三つ, 三個パックをもらえますか.
- News: 173 (Saturday sunny from the morning, about 二十八度, humid; 梅雨入り around the end of May) → open, f_hot; 174 (fireflies along the 土手, best 七時半〜九時) → f_news. 藤井さん only says she'd like to see them some time: nothing is arranged (day174-hotaru has her ring the bell at 七時 with the invitation; f-m: ハルト invites the player).
- New canon chosen: 藤井さん left her boots in 仙台 and had no cycling raincoat; she bought the long cycling raincoat (hood with clear sides), lemon-yellow boots with white polka dots (a size up for thick socks) and a folding umbrella to keep in her bag; the player bought flat 除湿剤 for the 押し入れ (changes colour when full; how many not tracked); the 雑貨屋's 「梅雨じたく」 shelf; the 店の人 an older woman; they peeked into the パン屋 on the way back.
- Pins: 水玉 1371410/2, 見ごろ 1259590, 焼きたて 1350590, 折りたたみ傘 2714020, のぞく 1470840/3, 梅雨じたく (gloss). Readings: 一個 いっこ, 六個 ろっこ, 一本 いっぽん, 二人 ふたり.
- validate warnings kept: see the YAML header.
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile; checked against news 173–174 and day174-hotaru (nothing arranged for the evening). One change: `t_poncho` 「自転車には、あまり向きではないですね」 → 「自転車向きではありませんね」 (more natural; still teaches 向き). Set `review: ai-checked`.
