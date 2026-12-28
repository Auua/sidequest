# Review: day235-yamaguchi

prompt: content/REVIEWING.md · input: review/day235-yamaguchi.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; slot home 夜, a little after 七時, Thu 22 July, the first 猛暑日 (ruling 5; C; news 235: the city's cool spots, the 図書館 among them), at グリーンハイツ's ground-floor postboxes (as days 199, 211). 25 nodes, no variants (the player polite to 山口さん, no first person but 私).
- **Calendar:** 山口さん works Mon/Wed/Fri mornings (canon 114, still true on day 171), so Thursday is her day off; she tells of Wed 21 July, her first workday in the school summer holidays (schools broke up Tue 20, ruling 1).
- **New canon:** a library うちわ 「夏休みは、図書館へ　市立図書館」 (she gives the player her spare); before 九時 children already queueing at the door; two boys fighting over an insect 図鑑 (both doing カブトムシ for their 自由研究); a girl still dithering at the shelves at noon over her 読書感想文 book (her mother: 早く決めなさい); older people came in to cool off. The 館長 (gender not given, as canon 199): 「感想文は、上手に書く必要はない。自分の言葉で書けばいい」.
- **Reads `summer_book`** (canon 223): n_chizu | n_asagohan | n_kawa name the bought book (half read); unset → n_book (no title). She'd like to borrow the other two at the weekend; nothing arranged. 山口さん: Saturday mornings full (the 十時 読み聞かせの会, canon 211/216), quiet after noon, no need to come early; a card in five minutes at the counter (canon 185). I did not mention the 花火 on Saturday (other agents' scenes).
- **Slip:** c_kansou option 3 (子どもがたくさんいると、図書館なのに、うるさそうですね) → y_slip (a lively library is a happy thing) → c_kansou_again (two options). Etiquette note hedged. c_hello and c_borrow are both-fine.
- **Targets** (all-profile nodes, no variants; the test checks every profile and every summer_book value):
  - g-te-ita: y_yesterday (九時前に着いたら、入り口の前に、もう子どもたちが並んでいたの: the state use), y_kids (男の子が二人、虫の図鑑を取り合っていたわ), y_girl (お昼になっても、まだ本棚の前で迷っていたのよ). New vs day26, day27 and day235-aircon-office.
  - g-ru-hitsuyou: y_kanchou (感想文は、上手に書く必要はない), y_early (朝早く来る必要はないのよ). New vs day34, day151 and day234-office-rules.
- Pins: うちわ 1419250 (団扇), あおぐ 1609000/1 (扇ぐ), 郵便受け 1747000, 図鑑 1370370, 取り合う 1327000/2, 迷う 1532710/2, 館長 1216240, にぎやか 1463480/2, 涼む 1554380, 言葉 1264540/2, カウンター 1036930/2; glosses 自由研究, 読書感想文. Readings: the book titles, 子ども室, 読み聞かせ, 午前中, 今夜, 涼み (base 涼む).
- validate warnings kept: 自由研究, 読書感想文 (glossed), the three titles and 二冊 (merged, not taught), 作れる (potential form).
- No typed node (the plan row is C only). Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. Thursday is 山口さん's day off (canon 114, 171); reads summer_book. Set `review: ai-checked`.
