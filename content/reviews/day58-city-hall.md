# Review: day58-city-hall

prompt: content/REVIEWING.md · input: review/day58-city-hall.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-24. All lines `source: authored`; the new grammar notes' examples are Tatoeba sentences (g-joshi-wa: 122770, 162747, 164029; g-ka-question: 137607, 1187304, 91016). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Tue 26 Jan, the 市役所 (station away `city-hall`, 昼), all profiles (D T). Ruling 2: 午後休 (work in the morning, out at 十二時, lunch by the station). The company reason: 総務 (西村, new name, mail only) checks the 通勤手当 every January; staff whose address changed last year hand in one 住民票の写し of the new address by Fri 29 Jan, without My Number, only herself. She moved here last autumn (canon had no date; the certificate fixes 令和八年十月三日 and the address 緑が丘二丁目十五番地 グリーンハイツ三〇五号 — the 市 stays unnamed).
- News (day 58, merged; per the controller's message): counters crowded since New Year; lunchtimes and Mondays can mean over an hour; Tue–Thu afternoons quieter. So: the counters look quiet, the desk says 十分ぐらい (お昼や月曜日には一時間以上), she is called in under ten minutes. Opening hours (八時半〜五時十五分) are not quoted.
- Grammar: new g-joshi-wa (vault "N＋partikkeli＋は (kontrasti ja aihe, では・には・へは)"): arrive (今日の窓口には), guide_answer (三番窓口では), guide_wait (お昼や月曜日には), tip (コンビニでは), pin (二階へは), close (二階へは、また今度). New g-ka-question (vault "Sか (kysymyspartikkeli)"): the staff's ご用件でしょうか, ご本人様ですか, 何通必要ですか, よろしいですか; her typed wait_q (どのぐらい待ちますか).
- Branches (R15): copies_q — one copy (the mail's 一通) → fee_one; two (a spare) → fee_two (六百円); both rejoin. purpose_q and wait_q have one direction (any polite request／any wait question with か); a statement without か (どのぐらい待ちます) is rejected — the point of the target.
- Etiquette slip (counter_choice): going to the empty 四番窓口 before her number is called (hedged: numbers are called in order; that counter may be busy with other work); counter_again offers the two waiting options. The option `en` is literal.
- Extra realism: マイナンバーカード lets her get a 住民票 at a convenience store (コンビニ交付, 六時半〜十一時); she doesn't remember the card's PIN (暗証番号); the reset is on 二階 — she leaves it for another day (the bank closes at 三時).
- Pins: 空く すく 1586265 s1 (空いて read すいて via a readings override), 丸 s1, 再設定 2357490 (lookup missed it). Readings: compounds merged (住民票, 通勤手当, 市民課, 番号札, 申請書, 勤務先, 暗証番号, 再設定), 来られ こられ (base 来る), 人 ひと (あまり人がいない read じん otherwise), 何分 なんぷん, 十分 じゅっぷん, 一通／二通／何通／通数, 午後休, numbers and the address. Kept warnings: listed in the header.
- Probes (real JMdict, /tmp/sidequest-w9c, not committed): 80 probes on purpose_q (25), wait_q (32), copies_q (23), wrong ones included. First run 69/80 (んですけど／のですが endings, どれぐらい／どれくらい, 何分待ちますか, どのぐらい時間がかかりますか, 待ち時間は長いですか, なんぷん (kuromoji read 何分 なんふん), digits 1通, bare 一通 missed); all added (何分 pinned なんぷん); final 80/80.
- Length: 27 nodes (1 end); 20 teach words on all paths together (19 on one path).

## Decisions

(controller's language review)

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
