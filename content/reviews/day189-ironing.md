# Review: day189-ironing

prompt: content/REVIEWING.md · input: review/day189-ironing.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 昼, Sun 6 June (ruling 9; F). 26 nodes, 20 teach words. Two variant nodes, both narration with no grammar teach: open (ブラウス → male シャツ) and c_tea (the unironed blouses / shirts). The player is polite to 佐藤さん throughout (私がやりますよ is fine for any speaker), so no other variants.
- Choices for ruling 9: a drizzly Sunday (news 189 is not in this branch; weather assumed); クールビズ since Tue 1 June (day 184); the creases are fold lines from the 衣装ケース (day 175). 佐藤さん's clock is a wall clock above her 食器棚 that chimes every half hour (三十分おきに); stopped since the morning; the cause is the battery (it runs again with a new 単三電池), 佐藤さん half-blames the damp. The batteries: the player's kitchen drawer, behind the packing tape, four AA. The clock is set at 一時二十五分 (she came at 一時二十分). 麦茶 or "another time" (not tracked). 佐藤さん's jars from yesterday are on her kitchen windowsill; the player's jar is beside her fridge.
- Slip: c_help option 3 (危ないですよ。もうお年なんですから) → slip (まだそんなお年寄りじゃないわよ……でも、お願いしようかしら) → c_help_again. Hedged note on offering help without citing age.
- Targets, all on nodes without variants and on every path: g-ima-nanji: sato_hi (今、何時？ — a neighbour at the door, casual-polite), sato_nanji (今何時だったかしら — setting the hands); g-doko-ka: sato_battery (どこかで買ってこないと), drawer (どこかにあったはずだ), sato_tea (何か冷たいもの、飲んでいく？); g-oki-ni: sato_clock (いつもは三十分おきに鳴る), sato_set (また三十分おきに、ボーンって鳴る), sato_jar (一日おきぐらいなら、大丈夫 — the every-other-day sense, contrasted with 一日一回). New situations vs day30, day24 and day68.
- Sources: authored. Tatoeba searched (時計が止まった 150511, 今何時ですか 172923, 何か冷たいものが飲みたい 158161, シャツにアイロンをかけなければなりません 215783); none fits a whole node in 佐藤さん's voice or the narration unchanged, so the lines are written fresh.
- Pins: しわ 1569740, 替える 1589780, 針 1366210/4 (clock hand), 年寄り 1598750/1, 合わせる 1284480/6 (set a clock), 調子 1429170/3 (condition), 途中 1582200/2 (in the middle of). Readings: 三十分 さんじゅっぷん, 二人 ふたり, 間 あいだ (梅雨の間), 一時二十分 / 一時二十五分 / 一時半, 掛け時計, 食器棚, 氷砂糖.
- No typed input, so no probe.

## Claude review (2026-12-27)

Read in full; g-ima-nanji (今、何時？／今何時だったかしら), g-doko-ka (どこかで買って／どこかにあったはず／何か冷たいもの) and g-oki-ni (三十分おきに鳴る／一日おきぐらい) all natural for 佐藤さん's stopped clock. tea: 「梅シロップのびんが並んでいる」 — 佐藤さん has only her own jar (the player took the other) → 「佐藤さんの梅シロップのびんが置いてある」 (EN updated). Set `review: ai-checked`.
