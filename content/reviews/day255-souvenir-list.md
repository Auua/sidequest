# Review: day255-souvenir-list

prompt: content/REVIEWING.md · input: review/day255-souvenir-list.md

No Gemini in Build 37: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夜, Wed 11 Aug (ruling 4; D). 30 nodes (incl. 6 flag branches), 37 teach words. yota_famous is a choice node whose text is 陽太くん's question (the card sentence for g-de-yuumei). No variants: 陽太くん never names the player (so no ちゃん／くん), the player's replies have no first person or gendered endings.
- Facts: the by-hand items per controller ruling (羊羹, two bags of 金魚飴 red and yellow, 父's 手ぬぐい in 和紙, the 日傘); the 焼き菓子 parcel arrives Thu 12 (canon 251); the 老舗 (244); 十二時二十二分着 (226); おばあちゃん asks every day what the sweet is (245). 健太さん is the player's いとこ, so 陽太くん does not live at the 実家: his news of the calendar is hearsay (〜になったって), and he will see おばあちゃん on Friday. Nothing about where 健太さん's family will be on Friday beyond 陽太: by lunch you'll be at おばあちゃんち.
- Flags read, never set: `obon_sweet` (mizuyokan | kuri_yokan | unset → sweet_plain), `papa_tenugui` (inaho | tonbo | unset), `yota_research` (tanbo | kawa | unset). The test checks state.flags is unchanged and the source has no `effects:`.
- Slip: c_secret option 3 (「羊羹だよ。老舗の、おいしいやつ。」) → yota_slip → c_secret_again. Etiquette hedged (a present kept a surprise; a child may let it slip).
- Targets (every profile, every path, no variants): g-de-yuumei on n_say (「羊羹で有名なお店のだよ」と言って渡そう) and yota_famous (そっちの町って、何で有名なの？ — the note's question form); g-muki on n_ame (子ども向きのお菓子) and n_tanbo (田んぼ仕事向きだ).
- Typed i_time: 十二時二十二分 (grid 4 × 9 + 12 plain); branch 1 → yota_hiru for お昼ごろ／十二時半ごろ／十二時すぎ (grid 3 × 18). Probe with the real dictionary: 51 answers, 0 mismatches — accepted 12時22分, １２時２２分, 12:22(に着くよ), じゅうにじにじゅうにふん, 十二時二十二分着だよ, 新幹線は十二時二十二分に着くよ, 午後十二時二十二分, 十二時二十二分に着くよね; branch お昼(ごろ), 昼ごろ, 12時半ごろ, 十二時過ぎ(だよ), 金曜日のお昼ごろ; rejected 十二時, 十二時二分, 十二時二十分, 二時二十二分, 九時十二分(に出る), 夕方, 朝, わからない.
- Pins/readings: 網 1534380 (not 網 もう), 綿 めん 1533330, 吸う 1228260/3 "absorb", 渡す 1444610/3 "hand over"; 金魚飴, 栗羊羹, 水ようかん, 自由研究, 十二時二十二分 merged. 出して (not 出そう, which kuromoji read でそう).
- validate warnings kept: 陽太くん, さくらちゃん, 金魚飴 (merged names), ① and ）② (list markers), LINE.
- Source: all authored.

## Claude review (2027-01-01)

Read in full. No changes. The list agrees with obon_sweet, papa_tenugui, takkyubin (Thu 12) and the 十二時二十二分 arrival; 陽太くん's LINE covers all three yota_research paths. Set `review: ai-checked`.
