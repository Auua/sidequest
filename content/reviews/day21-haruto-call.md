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

### Language review (Claude, Opus) fix round 1, 2026-12-22
Findings in .superpowers/sdd/2026-12-19-build3-week3/task-21-review.md.
- I-1 applied: present_tease now also accepts 教えてあげない (まだ／イブまで), 言わない／言えない (まだ／それは／イブまで), それはまだ秘密／内緒, まだ教えられない, プレゼントは秘密／内緒, 当日までのお楽しみ, ヒントは秘密／内緒, ヒントなし, ヒントもあげられない, 秘密だもん／内緒だもん, bare イブに渡すね, イブまで内緒にしておく, 当日まで秘密にしておく. 手袋 is still rejected.
- I-2 applied: the osoji_when plain branch adds する, 決めた／やると決めた／することに決めた, a もう決めた、 prefix, 来週の土曜／次の土曜日／次の土曜 (bare and with に), 〜の予定 and 〜に決めた after a bare day. 次の土曜(日)に and 土曜(日)の朝から are in the target prefixes; と考えている is in the target endings.
- M-3 applied: the etiquette note now reads （家族で集まるのは、お正月という人が多いです） / (for many, New Year is the family holiday), and 大勢でパーティーをしようと言うと.
- M-4 applied: 絶対／イブは絶対／その日は絶対 as target prefixes (イブは絶対 too in the plain branch), 残業しない／残業はしない in the plain core, and 24-hour times 十七時–十九時半 (digits match through the kanji-numeral rule) in a smaller grid. To keep work_end under ~8k answers, the rare prefixes 当日は, うん、その日は (target) and うん、たぶん (plain) were dropped: 7,412 answers in all.
- M-5 applied (controller ruling): haruto_dinner adds まだ空いてるといいんだけど (空い pinned to あい／空く).
- M-6 applied (controller ruling): plan_later now says 予約できたら、店の名前をLINEするわ。待ち合わせの時間は、また相談しよう. Canon: he LINEs the restaurant's name on Monday; the meeting time is settled in day24-plan; 定時 has no clock time and day25-leave-on-time must fix one or avoid quoting one.
- M-7 recorded, no change: accepting 今週の土曜日 is lenient on purpose; osoji_plain keeps 土曜か (he knows the 大掃除 is on Saturday).
- Probes: the reviewer's set 98/98 and my own 111/111 (f-m, real JMdict).
- New validate warning "待ち合わせ" in plan_later: the card uses the authored gloss (export checked); justified in the header.
