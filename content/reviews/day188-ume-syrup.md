# Review: day188-ume-syrup

prompt: content/REVIEWING.md · input: review/day188-ume-syrup.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 朝 → ３０６ (ruling 7; D C T). 28 nodes, 21 teach words; male variants only on ren_hi and slip_reply (お兄ちゃん); no target on them.
- Choices for ruling 7: the farm is 「山田農園」 (和歌山); 中島さん has an errand until 十二時 and leaves 蓮くん with 佐藤さん (met in the corridor, brief), collects him at 十二時; the balcony plants are 佐藤さん's ミニトマト; the rain stopped overnight. Recipe exactly as canon 181 (1 kg + 1 kg per jar, two jars, frozen the night before, layered, shaken daily, about ten days). News 188 (the 公民館 class) and 185 kept: 佐藤さん mentions the class; she makes hers at home.
- Slip: c_shoes option 3 (stepping up chatting, shoes left as they fell) → 佐藤さん: 蓮くん copied you, both pairs pointing every which way → c_shoes_again. Not day 175's (offering to pay) or day 84's (doing it all for him).
- Targets: g-niyotte on leaflet1 (私たち家族によって、一つ一つ手で摘み取られました) and leaflet2 (祖父によって植えられた／孫によって描かれました; create verbs as the note says), with sato_e saying it actively (お孫さんが描いたんですって) as the note says speech does; g-ga-s2 on leaflet1 (傷みやすいですが、冷凍すれば…), sato_ga (作るのは簡単ですが、待つのが長いのよ), nakajima_thanks (何もできませんでしたが、…); g-ni-wo-yaru on sato_mizu (ミニトマトに水をやってくれる？), ren_mizu (朝顔に水をやってるんだよ), balcony (ミニトマトに水をやった). New vs day17／day147 (bread, 手土産), day18／day19 (toasts), day53 (feeding the fish).
- Pins: 傷む 1432710/2, 迎え 1253180/1 (reading pinned noun むかえ), ヘタ 1011310, ゆする 1584985/1, びん 1491120, glosses for 梅シロップ, 梅仕事, 山田農園, 竹串. Readings: 手 て (noun; 手で was read しゅ), 表 おもて, 間 あいだ, 二人 ふたり, 向い → 向く, 六月五日 ろくがついつか, 十日 とおか, 一袋 ひとふくろ, 南高梅 なんこううめ.
- validate warnings kept: 南高梅, 三十年前, 小学三年生, 一キロ, 四リットル (merged), 梅仕事／竹串／梅シロップ (glosses), 1, kg, 10 (digit accepts), 手伝える (お手伝いできた split).
- Sources: all authored (no Tatoeba sentence fits; 花に水をやって… lines are about other scenes).
- Probe (real JMdict, f-m): sugar_q 30 inputs (一キロ／いちキロ／1キロ／１キロ／1kg／１ｋｇ／千グラム, です／入り／持ってきました／持ってきた／買いました／の袋です／あります, はい／ちょうど, fillers): all accepted; 二キロ, 2キロ, 五百グラム, 十キロ, 一袋です (no amount), わかりません rejected. days_q 43 inputs: 十日／とおか／10日／１０日 with ぐらい／くらい／ほど, です／かかります／で飲めます／かかるそうです／だそうです／かな, 十日後, あと／だいたい: accept; 六月の半ば(ごろ／には飲めます), 十五日ごろ, 15日ごろ, 再来週(には飲めます): branch; 一週間, 一か月, 明日, 来週, 二十日, 五日, わかりません rejected. 73 checks, 0 unexpected.

## Claude review (2026-12-27)

Read in full; 蓮くん is 中島さん's son (ruling 7); the recipe agrees with canon 181 and news 188; the 山田農園 leaflet carries g-niyotte naturally (written style); g-ni-wo-yaru natural. sato_ga 「作るのは簡単ですが、待つのが長いのよ」 mixed polite and casual in 佐藤さん's speech → 「簡単だけど」, and it no longer teaches g-ga-s2 (leaflet1 and nakajima_thanks still do; test updated). Set `review: ai-checked`.
