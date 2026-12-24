# Review: day102-dentist

prompt: content/REVIEWING.md · input: review/day102-dentist.md

No Gemini in Build 15: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station away `dentist`, 夕方 四時半 (ruling 5; T). The follow-up from 10 Feb; she left at 四時 and goes home afterwards. Brushing before the check-up (slip: straight to reception after a cookie → `_again` with the two brushing options), 診察券, 鈴木さん's LINE (typed 辞書形＋ところです; plain まだです／これからです → wait_plain), the check (filling fine, gums firmer, plaque between teeth; two both-fine choices), ば〜のに in her thought about the floss, typed promise (寝る前にフロスを使うようにします), 定期検診 in September by postcard, 千二百円, typed た形＋ところです to 鈴木さん (plain 終わりました → done_plain), the close (tomorrow is 田中先輩's last day). 25 nodes, 20 teach words.
- Grammar: no new target; review g-tokoro-desu (suzuki_ok, wait_plain, done_plain, suzuki_reply, and the typed targets), g-ba-noni (noni: 毎晩、ちょっと使えばいいのに、いつも忘れてしまう — self-reproach; the reviewer may judge whether 〜ばいいのに about oneself reads naturally here; ruling 5 suggests it).
- Facts chosen: toothbrush alone removes about 六割 of plaque between teeth (the figure commonly given in Japanese dental advice, hedged with と言われている); 千二百円 for a check-up without X-ray at 3割; dentists commonly send a リコールはがき.
- Typed nodes probed with the real JMdict: 71/71. wait_q 28 (今から／これから × 診てもらう／見てもらう／呼ばれる／入る／始まる ところです, 待っているところです, まだです openers; plain → wait_plain; misses: はい, 終わりました, 今、終わったところです, 大丈夫です, 今から帰ります). floss_q 21 (使うようにします／使います／使ってみます／忘れないようにします／フロスをします, 毎晩／毎日／寝る前に, 今日から／これからは; misses: はい, 分かりました alone, 朝使います, 使いません). done_q 22 (今／ちょうど 終わったところです, 出たところです, お疲れ様です opener; plain → done_plain; misses: はい, 今から診てもらうところです, まだです, 大丈夫です).
- Pins: 詰め物 1659660/3, しみる 1391120/2, 汚れ 1612200/1, 以上 1155120/5 ("that's all"). Readings: 間 あいだ, 何 なん, 既読, 全体的, 引き締まって (base 引き締まる), times and numbers.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
