# Review: day33-osechi

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 5; the controller adds the language review.

- Sources: greet_reply is tatoeba:80729 (明けましておめでとう。); the g-mo examples are tatoeba:12218067 and 152212, the g-chan-kun example tatoeba:74994. The rest is authored.
- Scene: Fri 1 Jan 2027 (元日), 朝 at the 実家 (no-walk slot, away: jikka), then lunchtime. 母 cues the greeting (今朝は「おはよう」じゃなかったね); 父 answers 明けましておめでとう, おばあちゃん おめでとう and 〜ますように. 母 packed the 重箱 last night (canon day 22). osechi_dish: datemaki → 母 made two rolls because she asked; nishime → plenty, 父 likes it too; unset → no line. おばあちゃん explains: 黒豆 まめに働けるように, 数の子 子孫繁栄, 伊達巻 (like a 巻物) 学問, 海老 長生き (腰が曲がるまで), 栗きんとん (金色) 金運. The 祝い箸 slip (serving with the other end, the gods' end; hedged), then Nも for more food. お昼ごろ 健太さん's family arrives; he calls his children by bare name (陽太、さくら), 陽太くん calls the player {player}ちゃん (male players {player}くん), さくらちゃん hides behind her father; the player greets them with くん／ちゃん and hands over the お年玉 from the ポチ袋 (day 28). Closing: 初詣 after lunch.
- Grammar: new g-mo (vault "Nも (myos, sama patee)") on box, dish_nishime, mo_q, mo_yes, mo_plain; new g-chan-kun (vault "～ちゃん・～くん") on kenta, yota, kids_q, kids_bare, thanks, close. Review: g-te-oku (box), g-you-ni-mokuteki (mame, datemaki_mean, kinton), g-to-kaite-aru (kinton 〜という意味), g-ageru-morau (otoshidama).
- Branches (R15): mo_q — Xも／Xも＋verb／N1もN2も (main) vs the same without も (X, Xを食べたい, Xがいい, Xにする → mo_plain, where 母 models ほかの料理も／お雑煮も; rejoin). 伊達巻も is rejected (she already has it). kids_q — both names with くん／ちゃん (陽太ちゃん too, used for small boys) vs bare names, as their father says (→ kids_bare: 健太さん says they like くん／ちゃん; rejoin). One name only or さん／swapped suffixes miss the instruction.
- Readings pinned: 今朝 けさ (kuromoji: あけさ), 二人 ふたり, 元日 がんじつ, 居間, 重箱, 明けましておめでとう (merged), dish names (煮しめ, 栗きんとん, 金運 split by kuromoji), 子孫繁栄, 祝い箸, 取り箸, 反対側, お雑煮, 健太さん, 陽太くん／陽太, 呼び捨て, お年玉, ポチ袋, 初詣. Pins: まめ 2827450 s2 (healthy, not the bean), 伊達巻 1667710 s2 (the omelette, not the sash), 巻物 s1, 明けましておめでとう 1532270, お雑煮 1001930, お年玉 1270580, いとこ authored gloss.
- Engine note: おせちの is tokenized おせ＋ちの and the Build-5 KANA_NOUNS merge misses it (おせちを／おせち料理 are fine), so the text avoids おせちの.
- Probe (real JMdict, /tmp/sidequest-day33-osechi, f-m and m-f): 125/125 as intended after adding bare N1もN2も pairs, 食べたいな, X と Y (plain), 本年もよろしく and 久しぶりだね.
- validate warnings kept: 陽太／陽太くん (name), いとこ (authored gloss), 働ける (potential), せる (hint).
- Length: 28 nodes; 22 teach words on the unset path (23–25 with the dish line or kids_bare).

## Claude review (2026-12-23)

- `greet_reply`: 父 now says 「明けましておめでとうございます。今年もよろしくお願いします。」 (his stiff polite speech, canon; day 35 has him polite to her too).
- Engine: kuromoji splits おせちの as おせ＋ちの; the tokenizer now splits a glued particle back off (おせち＋の), with a test.
Set `review: ai-checked`.
