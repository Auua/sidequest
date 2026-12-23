# Review: day26-thanks

prompt: content/REVIEWING.md · input: review/day26-thanks.md

No Gemini in Build 4 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-23. All lines `source: authored`; grammar-note examples are Tatoeba verbatim (194964, 83938). 読み lines in the export read line by line; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Fri 25 Dec night, LINE (phone), f-m only. Facts from day25-christmas as given in the brief (ルーチェ, 7時 at the station, her gloves); his gift to her is only プレゼント and the quest reads no flag (test checks no 革／毛糸／gift_item). The controller may align it once day25-christmas lands. Also fixes Saturday's lunch (十二時, 駅前のファミレス) for day27-haruto-lunch.
- Grammar: g-you-ni-mokuteki (vault "Vように (jotta, niin etta)", shaky; separate from g-you-ni-suru／g-you-ni-naru, and its note says so): 手が冷たくならないように (gloves), 昼に間に合うように (start_plain, typed target), 遅れないように (start_ok), 間に合うように早起きしよう (sticker). Review: g-no-ni-youto (選ぶのに迷った), g-toori-ni (約束どおり).
- Branch (R15): start_q — a plain start time (八時から／朝早く始める) → start_plain, which models 昼に間に合うように. Deliberate misses: うん, 大丈夫 (answers only the second question, gives no start), 昼に間に合うように (no action), 十二時, 夜から始める.
- Pins: お礼 1270810 s1 (was read おひや by default lookup), 迷う s2 "to waver, to hesitate", ひく 1169250 s6 (風邪をひかない in an option; popup-suspect otherwise), 大掃除, スタンプ s2. こっちこそ has no JMdict entry and is not taught. お、昼に → おっ、昼に (お＋昼 merged into お昼 otherwise).
- Etiquette slip (first): a message that skips last night; hedged note on thanking again the next day.
- Probes (real JMdict, /tmp/sidequest-day26-thanks, not committed): 47 probes, 47/47 as intended after two rounds (added うん、 openers, 〜んだ cores, ごろから, ようと思う, 朝から頑張る; dropped bare 大丈夫 from the branch).
- Length: 17 nodes; 17 teach words.

## Decisions

(controller's language review)
