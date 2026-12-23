# Review: day55-train

prompt: content/REVIEWING.md · input: review/day55-train.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent F), 2026-12-23. One Tatoeba line (conductor: 142084 切符を拝見いたします。); the rest `source: authored`. Grammar-note examples are Tatoeba (g-wo-tsuuka: 96177, 126099, 123155, 89164). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sat 23 Jan, 朝, station away slot `express` (ruling 2/7). All profiles: alone (一人旅) on f-f, m-f, m-m; f-m with ハルト via `variants: when: { player: female, partner: male }` on platform, ticket, board, seat_q (accept adds 私たちの席), luggage, ask_transfer, kitagawa, local, tunnel, photo, mama_reply, arrive. They meet at the station at 八時 (day-54 LINE per the brief).
- Times chosen (new canon): 特急 八時半発, 北川 九時四十五分着; 雪野線 (two cars, push-button doors) from 北川's 四番線 at 十時ちょうど, 雪野駅 十時四十分着 (about two hours plus the change). Seat: 指定席, 三号車, 十二番 (window); a man sat there by mistake (his was 十三番).
- Grammar: new g-wo-tsuuka (vault "Nを (kulkureitti, läpi ja yli)"): depart (町の中を走って、川を渡った), local_depart (田んぼの中を走って、橋を渡る), tunnel (トンネルを抜けると), and the typed mama_where (雪の中を走ってる／トンネルを抜けたところ). Review: g-ni-noru-wo-oriru (特急を降りて, 北川駅を出た), contrasted in the new note (駅を出る = leaving; トンネルを抜ける = going through).
- Etiquette slip: phone — answering 母's call in the seat (hedged; many step out to the デッキ or reply by message); phone_again offers the two others. Option en is literal.
- 母's f-m mama_reply echoes day35-goodbye's teasing about "the person on the phone on New Year's night". Her call has no errand ("急ぎの用事じゃない"), so nothing is left open for day 56.
- Pins: 向かう s2 (head towards), 抜ける s8 (go through), しばらく s2 (for a while), すげえ gloss (f-m only; the pin warns on other profiles). Merged readings: place names, times, 三号車, 十二番, 四番線, 二両, 指定席, 一人旅.
- Probes (real JMdict, /tmp/sidequest-day55, not committed): 123 probes over the three inputs (seat_q 42, ask_transfer 40, mama_where 41; f-f and f-m runs), wrong ones included (どいてください, 私の席です, 何番線, 雪の中で走ってる, トンネルに入った, 川を渡ってる). 123/123 as intended on the first run after writing the lists. 川を渡ったところ is not accepted: the river was crossed on the 特急, before 北川.
- Length: 23 nodes; 23 teach words on the alone path, 24 on f-m (振る, 並ぶ, 見合わせる replace 一人旅, 窓側).

## Decisions

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
Times (特急 八時半, 北川 九時四十五分, 雪野線 十時, 雪野駅 十時四十分) are canon; they fit day 54 (bus 二時半).
