# AI cross-check: day21-haruto-call

prompt: content/REVIEWING.md · input: review/day21-haruto-call.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-22: not run

`npm run ai-review day21-haruto-call` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.092). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-22 (Claude, Opus)
- 読み lines read in the export: 九時 くじ, 一年分 いちねんぶん (merged), 本題 ほんだい, 二人 ふたり (pinned; kuromoji gave ににん), 日本 にほん and 大勢 おおぜい in the etiquette note (pinned; にっぽん／たいせい otherwise), 決まり きまり (pinned to the noun; kuromoji tagged the stem of 決まる), 定時 ていじ, 実家 じっか, 年末 ねんまつ, 二十四日 にじゅうよっか, 二十六日 にじゅうろくにち, 行って いって, LINE らいん, （笑） わら.
- Popup senses (export `(teach)` rows), pinned: 決まり 1609660 s2 "settlement; conclusion", 切る 1384830 s4 "to hang up (the phone)", 待ち合わせ authored gloss "meeting up (at an agreed time and place)" (JMdict has only "appointment"). The rest show the right first sense (イブ "eve (esp. Christmas Eve)", ケチ "stinginess", たまる "to collect; to accumulate").
- Canon: ハルト calls at 9時 on Sunday as set up in day19-after; Christmas was undecided before the call. Her day (osoji plan, supermarket: 重曹, ゴミ袋) is in the today options; the 大掃除 is Sat 26 Dec. The gloves (day20-gift) stay a secret: present_tease accepts only refusals; 手袋 is rejected (tested). Year end at her family's (実家) without naming return_day. Christmas Eve itself is left to day25-christmas: this call only agrees on dinner for two after work; the restaurant is booked on Monday and the place and time follow by LINE (day24-plan). Saturday lunch together as a cleaning break sets up day27-haruto-lunch (駅前のファミレス only as an example, とか).
- Grammar: new target g-you-to-omotte-iru (new note, vault "Vようと思っています (harkittu aikomus)", status shaky; coverage-map rows 54/90; vault-suggest lists V(意向形)と思っています as unlinked): ハルト's 予約しようと思ってる, 掃除をしようと思ってる (osoji_plain), 早く帰ろうと思ってる (work_plain); her typed 土曜日にやろうと思ってる and 定時で帰ろうと思ってる. Note examples are Tatoeba 80311, 187160, 11007631. Review: g-toori-ni (約束どおり), g-deshou-q (プレゼントだろ？).
- Branches (R15): osoji_when and work_end each branch plain answers (the day alone, やる／つもり／ことにした／予定／〜ようかな; 定時／六時に終わる／帰れると思う…) to a line where ハルト models the target with his own plan, then rejoin. An answer to いつ without a day, another day than Saturday, and bare うん are rejected. Any end-of-work time from 五時 to 七時半 is accepted (canon gives none).
- Slip: what_do option 3 (a big party with people from work) → etiquette note (Christmas Eve as a couples' day in Japan, New Year for family; hedged) → what_again with only the two good options; no partner point. Its `en` does not give the slip away.
- Typed answers probed with the real JMdict (96 probes, f-m only (the quest is f-m only), /tmp/sidequest-day21-haruto-call, not committed): 96/96 as intended after two fix rounds (added the day without に, 今週末, には出られる／帰れると思う, イブまで楽しみにしていて, お楽しみに).
- Length: 21 nodes; 22 teach words, 20 on the main path (過ごす only at what_again, 残業 only at work_plain).
