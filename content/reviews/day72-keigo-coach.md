# Review: day72-keigo-coach

prompt: content/REVIEWING.md · input: review/day72-keigo-coach.md

No Gemini in Build 11: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored. `profiles: [f-m]`, `presentation: phone`. 25 nodes, 18 teach words; three typed practice answers (P with T).
- Grammar (coverage map rows for day 72, new; notes created in this build): g-tokubetsu-kenjougo (申します, おります, 伺います; typed in work_q and bye_q), g-ni-nareru (h_nareru 敬語に慣れてない／すぐ慣れる), g-chau-toku-teru (ハルト: 何してる, 張り切っちゃってる, 見てる, 言われちゃう, 座ってて, 言っとく, 緊張してる, 待ってる). Review g-sasete-moraemasen-ka (h_help; typed in help_q). Ruling 8: all three new targets are also taught in day72-kohai-question.
- R15: plain polite answers (働いています, エンジニアです; また来ます) are correct, so they branch to gentle ハルト lines (h_work_plain, h_bye_plain) that suggest おります／伺います. Offers in お〜する (お手伝いしましょうか) and 手伝わせてください go on in help_q.
- Canon kept: his mother friendly 'like a friend', his father 無口 but not angry, 十一時 at いつもの改札. New: his mother has been reading cookbooks since Monday; ハルト will tell his father beforehand to go easy on her. No facts about his father's hobbies (left to agent F).
- Etiquette: deciding not to talk to a quiet father (hedged).
- Pins: 張り切る 1427870, 付き合う sense 3 (go along with); readings 真似 まね, ばっちり merged.
- Probe: work_q 41 (20 → h_work_ok, 12 → h_work_plain, 9 wrong incl. いらっしゃいます), help_q 35 (25 right incl. 頂けない, お皿を運びましょうか; 10 wrong incl. 手伝ってください, お手伝いしてください), bye_q 32 (20 right incl. 参ります, お邪魔します; 3 → h_bye_plain; 9 wrong incl. また行きます, またいらっしゃいます, お邪魔しました). 108/108 after adding 片付けを手伝わせていただけませんか, はい、ぜひ and the また来ます branch.
- validate warnings kept: ハルト, せる.

## Claude review (2026-12-24)

- `worry` option 2: 「彼のご両親は初めてだから」 → 「ハルトのご両親に会うのは初めてだから」 (she is talking to ハルト himself).
Set `review: ai-checked`.
