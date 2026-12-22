# AI cross-check: day21-supermarket

prompt: content/REVIEWING.md · input: review/day21-supermarket.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-22: not run

`npm run ai-review day21-supermarket` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.060). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-22 (Claude, Opus)
- 読み lines read in the export: 食料品 しょくりょうひん, 一週間分 いっしゅうかんぶん (一週間 pinned; kuromoji gave いち), 冷凍食品 れいとうしょくひん and 日用品 にちようひん (merged), 一袋 ひとふくろ, 詰め替え用 つめかえよう (詰め替え pinned to the noun; kuromoji tagged the verb 詰め替える), 段 だん, お得 おとく (merged), 時期 じき, 入口 いりぐち, 一キロ いちきろ, 七番 ななばん, 四十五リットル よんじゅうごりっとる, 十枚入り じゅうまいいり, 三十枚入り さんじゅうまいいり, 冷凍庫 れいとうこ, 溶ける とける.
- Popup senses (export `(teach)` rows), pinned: 段 s2 "shelf, layer, tier" (s1 is "step, stair"), コーナー s3 "area, department, section" (s1 is "corner, bend"), お得 1002520 "good-value", 詰め替え 2863495 "refilling", 大掃除 1414390, ゴミ袋 2106370. The rest show the right first sense.
- Facts: Sun 20 Dec, 夕方, after day21-osoji-plan (list on the fridge: 重曹, ゴム手袋, お風呂用の洗剤, ゴミ袋 45リットル; food for the week; she has never bought 重曹). Store: 駅前のスーパー as in day1-super (aisle 3 eggs at the back; this quest adds aisle 7 for bin bags and tissues, and a seasonal 大掃除コーナー near the entrance). Japanese supermarkets sell 重曹 in food and cleaning grades (食品用 is finer and dearer and also cleans; 掃除用 comes in larger, cheaper bags), and put year-end cleaning goods in a seasonal corner: the clerk's line is hedged with 今の時期は. Frozen food left on a dry-goods shelf thaws and may become unsaleable; the etiquette note is hedged (ことがあります／安心です).
- Grammar: new target g-doko-desuka (new note, vault "Nはどこですか・どちらですか (missä)", status new; coverage-map rows 53/89): ask_soda (typed 重曹はどこですか), ask_bags (typed ゴミ袋はどちらですか, hints steer to the polite どちら; どこ accepted too), and どちら = "which (of two)" in the clerk's question at kind (the note explains both meanings). Review: g-counters (一袋, 一キロ, 十枚入り), g-nakute-mo-ii (買わなくていい).
- Branches (R15): kind — the intended answer is the cleaning kind; "either／what's the difference／which is better／can the cooking kind clean too" branch to kind_diff (clerk explains) → kind_pick (she picks the cleaning kind) → rejoin. A bare 料理用です is in neither list (she wants it for the 大掃除; not a fair answer). ask_soda pins 重曹 in its text, so a question about the bin bags is rejected there (tested); ask_bags rejects a 重曹 question.
- Slip: gyoza option 2 (leave the frozen 餃子 on the tissue shelf) → gyoza_again with only the two remaining options. Its `en` does not give the slip away.
- Typed answers probed with the real JMdict (80 probes, f-m and m-f, /tmp/sidequest-day21-supermarket, not committed): 80/80 as intended after one fix round (added 重曹って／ゴミ袋って＋ありますか and 〜がどこにあるか教えてください). Intended misses: はい, bare どこですか／どちらですか, bare 重曹, 料理用です, the other item's question, 重曹が置いてある所はどこですか (unusual).
- validate warnings kept: 一キロ, 七番, 四十五リットル, 十枚入り, 三十枚入り (merged readings; not JMdict headwords) and the bare digits 45 in ask_bags answers (digit forms beside the kanji ones). None is a teach word.
- Length: 22 nodes (≤30); 23 teach words, 21 on the main path (お得 only at kind_diff, 溶ける only at gyoza_again). 重曹 and 大掃除 are not re-taught (day21-osoji-plan taught them this morning).
