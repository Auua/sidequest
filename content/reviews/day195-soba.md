# Review: day195-soba

prompt: content/REVIEWING.md · input: review/day195-soba.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: soba-ya`, Sat 12 June (ruling 7; C T). **Slot time 昼, not the plan's 夕方:** both day189 quests (canon) planned lunch here, and day195-ajisai ends just before 十二時 with the お寺の人 sending them early to beat the festival queue; a 夕方 soba would have needed a reason to skip lunch. The afternoon (old streets) and the train home are told in `out`, not played. 26 nodes, 20 teach words.
- Companion: 藤井さん on comp_queue, comp_order, comp_eat, close and the choices c_queue / c_eat (options address her) and c_train (text); f-m: ハルト replaces her through `variants: when: { player: female, partner: male }`. Romance only in f-m: c_eat option 1 (今日は、紫陽花も見たからじゃない？ ……二人で。, partner +1), close (傘、こっちな). The player is plain to 藤井さん with no first person and no gendered endings: no male variants. With the 店の人 the player is polite.
- Bring-back target **g-nan-nani**, all on nodes with no variant: wonder (何が入っているんだろう: なに), staff_count (何名様ですか: なん before a counter), order_ask (ご注文は何になさいますか: なに before に; tatoeba:12556411 verbatim), sobayu (何時の電車: なん). Repeat **g-joshi-wa**: staff_train (四時台までは), out (帰りの電車までは). Day 36 used 何 for a souvenir's flavour.
- Slip: seat option 3 (sitting at the uncleared table and pushing the bowls aside) → seat_slip → seat_again (two good options).
- Typed: order, the player's own dish. Every dish on the お品書き is orderable (Stage 2 lesson): ざるそば／天ざる／かけそば／山菜そば (+ ざる, かけ, 天ざるそば, 私は／私も) × ください／をください／をお願いします／にします／で／でお願いします／でいいです／がいいです／を一つ…／にしようかな; and 同じもの／同じの forms after the companion's order. The scene doesn't track the dish. A bare そばをください (which?) is in no list. Probe with the real dictionary: 45/45 as expected (34 accepted incl. kana, openers じゃあ／えっと／すみません; 11 rejected: そばをください, ラーメン, うどん, 天ぷらそば, お茶…). ざるそばください (no を) had to be added.
- Continuity: `out` says 帰りの電車までは (not 四時十分) because c_train option 2 leaves the train undecided.
- Pins: 打つ 1408810/8 (make noodles), 山菜 1302860, 奥 1179320/1, 裏 1550190/2 (behind), 会計 1198430/4 (settling the bill); glosses: お品書き, 打ちたて, そば湯. Readings: merged prices, 何名様, 何時, 四時台, 四時十分, そば粉, そば湯, 天ざる.
- validate warnings kept: 月見寺, ハルト (names); 天ざる (dish name, not taught); merged prices / 何名様 / 二名 / 何時 / 四時台; 打ちたて, そば湯 (merged; glosses); せる (お待たせ, すませる split), お待ち, 座れる (furigana right).
- Sources: order_ask tatoeba:12556411; the rest authored (228460 いらっしゃいませ、何名様ですか doesn't fit after a queue: the 店の人 says お待たせいたしました first).

## Claude review (2026-12-27)

Read in full in both companions; lunch (昼) instead of the plan's 夕方 is right — canon 189 planned lunch in both profiles and ajisai ends before 十二時 (accepted). お品書き agrees with canon 111; 何名様／何にするか／何時の電車 (g-nan-nani); 四時台までは (g-joshi-wa). No changes. Set `review: ai-checked`.
