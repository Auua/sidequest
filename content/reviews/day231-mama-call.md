# Review: day231-mama-call

prompt: content/REVIEWING.md · input: review/day231-mama-call.md

No Gemini in Build 33: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夜, Sun 18 July, 九時 (ruling 8; C), a still, hot night (三十三度 in the day, news 231's 三連休). 24 nodes, no variants (plain to family, no first person). Closing differs from 224 (charger) and 217: she writes the arrival in her 手帳 and wonders whether 父 will really stay in tomorrow.
- **母:** glad the 新幹線 was booked (assumes the player told her after Tuesday's booking, as 母 asked on day 224 — day226 is agent C's; see the report). **父 won't rest (g-you-to-shinai):** even on the 三連休, the 田んぼ in the morning and again at noon to check the water (the 中干し ended in early July, canon 217, so the water is back in; canon 217 had him going only mornings and evenings — 母's complaint is that today he broke that).
- **Slip:** c_heat option 3, 「もう年なんだから、田んぼは、そろそろやめたら？」 → 母: never in front of him; the 田んぼ is his pleasure; say you worry about his health → c_heat_again (two caring options). Etiquette note hedged.
- **父 (polite):** 母さんは、大げさです。暑いですけど、…水を少し見に行っただけですよ (g-kedo). The player: don't overdo it / hat | mornings and evenings only (not tracked); he wears the hat every day (canon 210) and says he'll stay in at noon from tomorrow.
- **The times (controller rulings):** the phone's 【予約確認】 (document): Fri 13 Aug 九時十二分発 → 十二時二十二分着, ７号車 １２番Ｃ（通路側）; return Mon 16 Aug 十五時二十分発. **The arrival 十二時二十二分 is new canon**, worked out from day 30 (十一時 → 二時十分, three hours ten minutes). Window seats were gone (narration; 母 on day 224: any seat will do). 父 wanted the time from the player directly, for the calendar (worded so it works whether or not she had LINEd it before).
- **Typed q_arrive:** accept the arrival (kanji, digits, 12:22, kana, with 着／着きます／の予定, with 八月十三日は／十三日は／昼の, or with the departure: 九時十二分に出て、十二時二十二分に着きます). Branches: the departure only → chichi_depart; a rough time (十二時半ごろ, 十二時過ぎ, お昼ごろ) → chichi_exact (父 wants the minute for the calendar); both back to q_arrive. Misses: 十五時二十分, 三時二十分, 十二時十二分, 十二時二十分, 二時二十二分, 七号車, はい. Real-JMdict probe: 47 inputs, all as expected.
- **父 at the 改札** before the car park fills (canon 224); lunch at home together, 母's そうめん (chichi_sou: そうですね agreeing she lands right at lunchtime — g-sou-desune). 母: he's already writing it on the calendar in red; おばあちゃん's calendar 「あと二十六日」 (18 July → 13 Aug; canon 217 had あと四十日 on 4 July). 母: 十六日は三時二十分ね; お盆は、駅も混むけど、気をつけて来てね (g-kedo).
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-you-to-shinai: mama_heat (こんなに暑いのに、ちっとも休もうとしないのよ), close (自分のことになると、なかなか休もうとしない). New vs day129 (藤井さん at her desk). Both about someone else, with worry, as the note says.
  - g-kedo: chichi_hi (暑いですけど — the です＋けど form), mama_bye (混むけど).
  - g-sou-desune: chichi_sou.
- Pins: 浮かぶ 1497430/3 (目に浮かぶ), 改札 1200840/2 (ticket gate), そうめん 1397410, 書き足す 1701730, 十分 1335080/1; gloss 通路側. Readings: merged times (九時十二分, 十二時二十二分, 十五時二十分, 三時二十分, 十二時半) and dates, ７号車, １２番Ｃ, 着 ちゃく and 月 げつ (noun guard, for the booking screen), 書き足し (base 書き足す), 中干し, 母さん.
- validate warnings kept: 中干し, 三十三度, 八月十三日, 八月十六日, ７号車, １２番Ｃ, 十二時半, 通路側 (glossed), 座れる.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. 十二時二十二分着 (three hours ten) is new canon and agrees with day 30; あと二十六日 to 13 Aug is right; 父 polite throughout. Set `review: ai-checked`.
