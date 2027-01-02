# Review: day276-emergency-bag

prompt: content/REVIEWING.md · input: review/day276-emergency-bag.md

No Gemini in Build 40: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夜 九時, Wed 1 Sep (ruling 4 and ruling 1; C T). 26 nodes, 40 teach words. No variants (藤井さん polite on LINE; the player casual-friendly to her as in canon 269; no first person).
- Facts: the bag holds water, food, the 懐中電灯 and 単三 from the typhoon week (canon 268), a radio and a copy of her 保険証 (ruling). It dates from the winter (the bag from her move, filled after the day-8 quake; the day-49 drill's crackers added). Added: 軍手, a mask, a towel, three 缶詰.
- New canon: the two old 500 ml bottles in the bag are best before 2027.09.10 (typed); the two 2-litre bottles bought on Tue 24 Aug are still unopened in the kitchen (canon 269 had them there; none drunk), 四リットル; three days at 一人一日三リットル = 九リットル, so she will buy three more 2-litre bottles after work on Thu 2 Sep. The torch's batteries come out and are kept apart in case they leak. 藤井さん will make her own bag and buy water a little at a time from the weekend.
- Slip: c_photo option 3 (sending the floor as it is, the 保険証 copy in the shot) → fujii_slip → n_unsend (送信取消) → c_photo_again. Etiquette hedged (personal information in photos).
- Targets (every profile, every path): g-ru-ni-wa on n_count (三日分の水をそろえるには、九リットル要る — the plan's line) and fujii_nine; g-te-wa-ikenai-kara on n_battery (液漏れするといけないから) and fujii_sold (また売り切れるといけないから).
- Probe (real JMdict, script in the worktree's scratch folder, not committed): q_date 45 inputs — 九月十日 in kanji, digits, full-width and kana, with です／まで／までに／だ／かな, 賞味期限は／期限は／今年の／2027年 in front, 今月の十日, 来週の金曜(日), 十日 alone all accepted; 九月一日, 十月十日, 九月十一日, 九月十四日, 九月 alone, 金曜日 alone, 2027.09.10 and 9/10 miss. q_liters 45 inputs — 九リットル in its forms (digits, kana, ぐらい／くらい, 要ります／いります／必要です, だよ／ですね／かな, with the reason 一日三リットルだから etc.) accepted; 一日三リットル／一人一日三リットルです／一日に三リットル → the fujii_per_day branch; 三リットル, 四リットル, 六リットル, 十リットル, 9L, bare 九, 五本 and 三かける三で九リットル miss.
- Pins: 奥 1179320/1, そろえる 1406120/1, 足す 1404700/2, 切れる 1384860/6 (期限が切れる), 要る 1546640, 写る 1321820, 単三 1417440, 別 1509430/2, 三日分 (gloss). Merged readings: 非常持ち出し袋, 懐中電灯, 液漏れ, 賞味期限, 右下, the amounts and the date (九月十日 くがつとおか).
- Source: all authored.

## Claude review (2027-01-02)

Read in full. One fix: 保険証のコピー → マイナ保険証のコピー throughout (the player has a マイナ保険証, canon 11; my ruling's wording was wrong); canon line updated. Water sums (4 L + three 2 L; 藤井さん's five bottles for 9 L) are right. Set `review: ai-checked`.
