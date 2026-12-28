# Review: day241-unagi

prompt: content/REVIEWING.md · input: review/day241-unagi.md

No Gemini in Build 35: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station slot `away: washokuya` 夜, Wed 28 July (ruling 4; controller rulings; C T). 30 nodes (the maximum), no variants (the player polite to 林さん and the 店員, plain to 藤井さん and 鈴木さん; first person only in the typed answer's free form).
- **Not a 丑の日** (Review Focus 3): n_ushi says it outright (今日は丑の日じゃない) and recalls last week's supermarket eel (canon 234). The dinner is a small 歓迎会 for 林さん; 部長 and 高橋さん too busy.
- **はなみずき and canon 97:** canon's はなみずき (washokuya) is near the 実家, a 新幹線 ride away; the plan puts this dinner at はなみずき by the station. I kept the plan and the place id and made it explicit: the player notices this shop has the same name as the one where おじいちゃん's 米寿 was held (n_name). **Concern for the controller:** if two shops of one name are unwanted, the cheapest fix is a new place id (e.g. `unagi-ya`) and dropping that sentence.
- **Menu (new canon):** うな重（肝吸い付き） 松 一尾 四千八百円／竹 四分の三尾 三千八百円／梅 半尾 二千九百円; grilled to order, about 三十分. 藤井さん 梅, 鈴木さん 竹 (just before payday), 林さん 竹. 松竹梅 pinned to the ranking senses (1349860/2, 1422230/2, 1473460/2; 1349920/2 for 松竹梅).
- **Typed `order`:** 竹 (→ staff_time; also 林さんと同じ…), branches 松 → b_matsu (鈴木さん: さすが), 梅 → b_ume (藤井さん: 一緒; also 藤井さんと同じ…). Grids: '' / 私は / 僕は / 俺は (/ 私も…) × grade, うな重の+grade, grade+のうな重 with 17 endings (で, でお願いします, をお願いします, お願いします, をください, ください, にします, を一つ…, 一つ…, がいいです, にしようかな, です, でいいです). **Probe (real JMdict, 53 inputs):** all 44 intended answers matched to the right node (incl. kana たけでおねがいします, まつをください, うめで, りんさんとおなじので, fillers じゃあ／えっと); rejected as intended: 竹を二つください, うな重をください, うなぎをください, 同じので (ambiguous: two grades ordered), 上をください, 松竹梅, 竹と梅, はい, ビールをください.
- **Slip:** c_wait option 3 (三十分ですか……。もう少し早くできませんか) → staff_slip (grilled one by one; you get it fresh) → c_wait_again. Etiquette note hedged. c_explain and c_bill both-fine.
- **Bill (ruling 1):** split four ways; the player covers the odd amount | a thousand yen more (both fine, not tracked); 林さん insists on paying her own quarter. No totals are stated (they depend on the typed grade).
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-goro: staff_time (お料理は、七時半ごろになります), n_served (七時半ごろ、うな重が運ばれてきた), close (九時ごろ、店を出た).
  - g-ndesuga: suzuki_door (七時に四名で予約した鈴木なんですが — the noun + な form), lin_q (この三つの違いが、よくわからないんですが……).
  - g-te-kudasaimasu: lin_warabi (林さん quoting her message home: お店の方が、わらび餅を出してくださいました), n_leave (いろいろ説明してくださって、ありがとうございました — the お礼 form).
- 林さん: polite, no slip today, never corrected; her eel ponds from canon 234; she has eaten うなぎ once, in 台湾 (new).
- Other pins: うな重, 肝吸い, 山椒, 歓迎会, 割り勘/1, 端数, 香ばしい, 評判/1, 座敷/1 (お座敷 merged with base), わらび餅, 多め, 奥/1, 焼く/2 (grill), 会計/4, むっと/2 (muggy); gloss 焼き方. Readings: 日本 にほん, the prices and counts, merged 給料日, 焼きたて, 焼き方, わらび餅, 歓迎会.
- Sources: authored (Tatoeba has no usable うな重／山椒 sentences).

## Claude review (2026-12-28)

Read in full. No changes. Not a 丑の日 (the 21st is recalled as past). The place id washokuya is used with an explicit line that this is a different shop with the same name as the one near the 実家 (canon 97). Set `review: ai-checked`.
