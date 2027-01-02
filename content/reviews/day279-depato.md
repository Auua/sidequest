# Review: day279-depato

prompt: content/REVIEWING.md · input: review/day279-depato.md

No Gemini in Build 40: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, 駅前のデパート's 地下一階 夕方 (station slot `away: depato`; ruling 7; C T), Sat 4 Sep, a little after 五時, the basement busy with evening shoppers. 22 nodes. Variants only for the sharing (n_think, close).
- The 和菓子屋 on the 地下一階 (canon 147; unnamed). **Price (agent F's call): 十五個入り 千二百円（税込）**, the only size; pickup 九月十四日（火）or 十五日（水）, 午前十時〜午後七時; orders from today (news 279) to 十二日（日）; made fresh in the shop on the pickup morning (作りたて).
- Sharing: f-m with ハルト (二人には少し多い; 七個と八個かな); others with 佐藤さん and 藤井さん (三人で五個ずつ). Nothing is said about where or how they watch the moon.
- The 店員 (接客敬語): fifteen in honour of the 十五夜; piled like a pyramid and offered; shape differs by region (関西: long, wrapped in あんこ — hedged with 〜そうです).
- Typed (q_date): the pickup day. Target 十五日 (the day itself, story ruling). 十四日 is on the poster, so it is a branch (R15): the 店員 takes it, then says 団子 go hard by the next day and the day itself is best; the player changes to the 十五日 (n_change) and the paths rejoin at staff_time. Probe summary in the YAML header: 51/51 right, 14/14 branch, 16/16 wrong rejected.
- Time: 午後 (c_time, both fine; no clock time). Payment 千二百円 at pickup.
- Slip: c_price option 3 (十五個も買うので、少しまけてもらえませんか) → slip_reply (prices fixed; soft ones on the day) → the two remaining options. Note hedged: at a デパート prices are fixed and haggling is generally not done; markets and some electronics shops differ.
- The 予約票 (document): 月見団子（十五個入り）一箱, お渡し 九月十五日（水）午後, 千二百円（税込）, {player}様. She keeps it in her purse.
- **Review points (no new targets; existing notes, nodes every profile sees):** g-tate on poster (作りたて) and staff_fourteen (当日の作りたて; 十四日 path); g-nai-uchi-ni on n_think (売り切れないうちに; base and f-m variant); g-ni-yotte-chigau on staff_shape (地方によって、形も違う); g-ba-ii on n_slip (この予約票を持ってくればいい).
- Pins: 十五夜 1334600, にぎわう 1463500/1, 積む 1382970/1, 巻く 1211200/2, 地方 1421450/1, かたい 1257110/1, まける 1497980/5, 代わり 1590770/3 (その代わり), お代 2695540, しまう 1305380/3, 承る 1349440/2, うす暗い 1475530 (うす暗かっ → base うす暗い), 様 1545790/1; glosses 月見団子, 予約票.
- Flags: none. Relationships: none.
- Sources: authored.

## Claude review (2027-01-02)

Read in full. No changes. 十五個 千二百円, pickup Wed 15 afternoon; the 14th branch (hard the next day) is a good R15 case; 関西's あんこ-wrapped 団子 is right. Set `review: ai-checked`.
