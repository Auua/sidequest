# Review: day86-cinema

prompt: content/REVIEWING.md · input: review/day86-cinema.md

No Gemini in Build 13: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station away `cinema` 夕方 (ruling 3; D T). One shared node graph; the base text is the 中村さん version (polite), `when: { player: female, partner: male }` variants swap the speaker to `partner` (ハルト, casual) on full, pick, film_mystery, film_drama, seated, after, and the narration in arrive (デート). Romance only in f-m (デート, partner +1 on the seat choice). 23 nodes, 28 teach words.
- Sources: all authored; the g-muke examples are verbatim Tatoeba (218388, 147506, 168467). Film titles 『ほしぞら郵便局』『最後の目撃者』『雨の日の約束』 are invented.
- Grammar: g-muke (new; vault "N向け (jollekin suunnattu)") on full (子ども向けのアニメ), muke_note, film_mystery (大人向けのミステリー), after (子ども向けでも). 大人向け is used for a mystery "for grown-ups"; I kept it next to 子ども向け so the contrast is clear (大人向け can also hint at adult content; here the context is a mystery film).
- Typed: pick (which film; R15: the mystery → film_mystery, the drama → branch film_drama), polite and casual registers both accepted (中村さん / ハルト), decision forms (にしよう／にしましょう／にします／がいい／で／かな／が見たい／を見よう／しよっか). Probe with the real JMdict: 46/46 as intended (f-m and f-f), incl. rejected アニメにしよう, どっちでもいい, はい, ほしぞら郵便局.
- Etiquette: keeping the phone on her lap to check the time during the film → phone_again with the two ways to put it away.
- Pins: ずつ 2006560, 予告 sense 2 (trailer), 埋まる sense 4 (seats filled); readings merged for 映画館, 天気予報, 家族連れ, 吹き替え, 券売機, clock times on the board.
- validate warnings kept: ハルト (name; f-m variants); 二月二十三日, the merged clock times, 二千円 and ほしぞら郵便局 (merged readings / invented title, no entry); 座れる (potential in a hint).
- Flag set: `day86_film` (mystery | drama), read in day86-taxi (fallback for unset).

## Claude review (2026-12-24)

- `outside`: the rain now matches the day-86 news (forecast: rain from the evening); she forgot her umbrella.
Set `review: ai-checked`.
