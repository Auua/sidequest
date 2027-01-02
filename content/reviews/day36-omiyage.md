# Review: day36-omiyage

## Author notes

Written by the implementer (Claude, Opus, agent C), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all lines authored. Grammar-note examples: g-tame-ni tatoeba:85550, 175497, 77321, 77478; g-nan-nani tatoeba:344924, 126573, 187577, 172923.
- Scene: Mon 4 Jan, 昼, office lunch break. Her box: 「雪のたより」 (invented local product: snow-shaped cookies sandwiching ゆず cream, twelve in a box, best before 20 Jan), bought at the 実家's station on 3 Jan (she left home early to buy it: Vために). The label as a document (shown before the flavour and "what is it" questions). Handing out (choice; the price boast is the slip → give_again). 田中先輩 on a diet since New Year (ダイエットのために), takes one anyway (せっかく), 何の味？ → typed flavour. 鈴木さん: これ、何ですか → typed answer; 午後の仕事のために. 部長: みんなのために → modest reply (choice, both fine). 中村さん swaps: her mother's 干し柿 (her 実家 sent mandarins on day 18, so a 実家 that sends food fits) → typed question これは何ですか (なん) etc.; her answer has 何も (なに). Leftovers to the 休憩室 with a note (document, ご自由にどうぞ); by evening the box is empty.
- 何 readings: kuromoji read 何 as なに before です／の／と／だろう, so the quest pins `何: なん` and `何も: なにも`; the test checks the token readings なんのあじ, なんですか, なにも.
- Pins: お土産 1002500 s1, ゆず 1605750, せっかく 1596090 s1, 形 1250220, 味 1526960, さっぱり 1005210 s7 (light food). 元気を出し merged with base 元気を出す (2101410).
- Probe (real JMdict, /tmp/sidequest-day36-omiyage, f-m): 114/115 as intended (flavour 38, suzuki_answer 37, nakamura_ask 40). The one miss: kana なんがはいっているんですか is accepted (an engine behaviour for all-kana input; AUTHORING says なん is not credited before が). Not fixable per quest; reported. Rejected on purpose: クッキーです／クリームです／いちごです (flavour: the label says ゆず); 雪です／ケーキです／お饅頭です (suzuki_answer); ありがとうございます alone, これは何 (casual), これはなにですか (wrong reading) (nakamura_ask).
- validate warnings kept: 十二個入り, 一月二十日 (merged, not taught).
- Length: 23 nodes; 18 teach words on every path.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
Engine carry-over: kana なんがはいっているんですか is accepted although なん before が is not credited (pre-existing, logged).
