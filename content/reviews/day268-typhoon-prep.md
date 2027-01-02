# Review: day268-typhoon-prep

prompt: content/REVIEWING.md · input: review/day268-typhoon-prep.md

No Gemini in Build 39: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, the supermarket 夕方 六時すぎ, Tue 24 Aug (ruling 3; C T). 23 nodes, one typed node (limit).
- 部長 at noon: 「明日は、台風が一番近づく。全員、在宅勤務にしよう。パソコンは、今日、持って帰りなさい。」 (ruling 1). The bag heavy with the laptop.
- The shop packed; the water shelf bare, the bread shelf almost empty. 藤井さん (also with her laptop) takes the last 食パン and offers to split the loaf (一斤は、一人だと多くて); they pay half each. 藤井さん's guess: the trains will stop tomorrow (only a guess; 計画運休 is news 269).
- 店員: more 2-litre water just put out in boxes just inside the entrance; the notice 【お水（２リットル）　お一人様　二本まで】; 藤井さん can't see it over the heads → typed.
- Slip: c_carry option 3 (「藤井さん、もう二本買って、一本、私に回してくれない？」) → fujii_slip (後ろの人の分が、なくなっちゃうんじゃないですか) → c_carry_again. Note hedged: per-person limits before a storm.
- Batteries: the 単三 shelf empty; 店員: handed out at the サービスカウンター just past the registers, one pack per customer. 藤井さん brings her ミニトマト and バジル in tonight (佐藤さん told her this morning).
- **Targets (all-profile, no variants):** g-n-ja-nai on thought (パンは、もう残っていないんじゃないかな), fujii_train (明日は、電車も止まるんじゃないですか), plus fujii_slip on the slip path; 藤井さん uses the polite 〜んじゃないですか, as the note prescribes for someone above you. g-ta-tokoro-ni on tenin_water (入り口を入ったところに), water_sign (入り口を入ったところに), tenin_battery (レジを出たところの、サービスカウンターで).
- **Deviation from the plan:** ruling 3 suggested 「買いに来たところに…」 (arriving just when the last bread was taken), which is the time sense of たところ. The note g-ta-tokoro-ni covers only the place sense (and says the time sense is different), so every target sentence uses place directions.
- **Probe (real JMdict, scratch script, not committed):** 52 inputs, 52 as expected. Accepted: 二本まで(です), にほんまで, 2本まで, ２本までです, 一人／ひとり／お一人様／一人で + 二本まで…, 〜って書いてあります／ありました／ある／あった, 〜と書いてあります, 〜買えます／買える／買えるそうです, 〜だそうです／らしい(です)／みたい(です)／だって, 〜になってます, bare 二本／二本です／一人二本です, with fillers or final よ／ね. Rejected: 三本まで, 一本まで, 三本です, 四本まで, 二リットル, 二本以上, 二本ください, 二つまで, 二個まで, 水, わかりません. Two misses found and fixed (〜って書いてある, 〜って). No branches: the notice is on screen, so other numbers are wrong.
- Pins: 棚 1416700/1, 空っぽ, 食パン, 一斤 1161940/2, 在宅勤務, 単三, 積む 1382970/1, 貼り紙 1427820/2, 背伸び 1472770/1, 残る 1304510, 伸ばす 1600290/3, 分 1502860/1 (noun), カウンター 1036930/2; reading 入り口 いりぐち.
- Sources: authored.

## Claude review (2027-01-01)

Read in full. No changes. 部長's work-from-home decision on Tue 24; the two-bottle limit typed; 藤井さん lives in the same building (206). ta-tokoro-ni in its place sense, as the note covers. Set `review: ai-checked`.
