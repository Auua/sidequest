# AI cross-check: day14-clothes

prompt: content/REVIEWING.md · input: review/day14-clothes.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-12 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | fit_room (2) | The English translation is truncated mid-sentence and missing a closing parenthesis: "(Put my bag down on the floor". | (Put my bag down on the floor and take off my shoes before entering) |
| 2 | shoes | The English translation translates 「お客様」 as "ma'am", but the player character is male in profiles m-f and m-m. | Oh, excuse me — could you take your shoes off here, please? |
| 3 | a_arrive | In profiles f-f and m-f, the player's partner is Yui (ユイ), but the line, reading, hints.ja, and English hardcode Haruto (ハルト). | Branch for profiles f-f and m-f to use 「ユイ」 (reading ゆい, English "Yui") in the text, reading, and hints.ja. |
| 4 | a_morning | In profiles f-f and m-f, the partner is Yui, but the line uses masculine speech (「やっと来れたな」「見てないんだろ？」) and hints.ja hardcodes Haruto. | Branch for profiles f-f and m-f with natural phrasing for Yui: 「やっと来れたね、水族館。朝はゆっくり寝れた？ 駅伝は見てないんでしょ？」 (en: "We finally made it to the aquarium. Did you get to sleep in this morning? You didn't watch the ekiden, right?") and update hints.ja to refer to ユイ. |
| 5 | a_tickets | In profiles f-f and m-f, the partner is Yui, but the line uses masculine speech (「マジか、大変だったな」) and hints.ja hardcodes Haruto. | Branch for profiles f-f and m-f with natural phrasing for Yui: 「マジで？ 大変だったね。でも、直ってよかった。はい、これ、会社の人にもらった招待券。入口の横の窓口で引き換えるんだって。」 and update hints.ja to refer to ユイ. |
| 6 | a_home | In profiles f-f and m-f, the partner is Yui, but the line uses masculine speech (「そうだな」「また来ようぜ」; note even says 「〜ようぜ」＝男の人のくだけたさそい方) and hints.ja hardcodes Haruto. | Branch for profiles f-f and m-f with natural phrasing for Yui: 「そうだね。病み上がりだし、明日から仕事だし、今日はこのへんにしとこう。また来ようね。次はペンギンも見よう。」 and update hints.ja/note to refer to ユイ. |

## Decisions

- 2026-12-12 #1: applied. The inline option's `en` had unquoted commas, so YAML cut it; it is quoted now and reads "(Put my bag down on the floor, take off my shoes, then step in)".
- 2026-12-12 #2: applied. "ma'am" dropped (the clothes path runs on every profile): "Oh, excuse me — could you take your shoes off here, please?"
- 2026-12-12 #3–#6: not applied. The aquarium nodes are reached only through the `day14_aquarium` flag, which day13-recovered sets on f-m alone (that quest is `profiles: [f-m]`), so on f-f / m-f the partner lines are compiled but never shown. Same approach as day13-recovered's flag and day14-water-heater's aquarium lines; noted in the quest header. If the aquarium date is later written for other profiles, these lines need partner variants.
- Post-review edits (controller's language review of b852491, fix round 1; no new Gemini run):
  - Important 1, applied: a_morning option 2 now reads それが、あんまり。８時半に起きたらお湯が出なくて、修理の人に来てもらってたんだ。
    (water-heater has her up at 8時半, so she did not sleep in); option 1 adds もう直ったけどね, so a_tickets' 直ってよかった follows on
    both options.
  - Important 2 + Minor 9, applied: wear_ask accepts the tag request (このまま着ていきます。タグを切ってもらえますか, タグを切って／取って
    もらえますか／ください, 着ていきたいので、タグを…); the bag branch accepts 袋で大丈夫です; the ungrammatical 袋に入れてお願いします is
    gone (tested as rejected). お願いします／そうします now take only はい／そうですね-style prefixes, not 寒いし／せっかくなので.
  - Important 3, applied: decide is now a plain-decision grid (acknowledgement prefixes × decision cores), a reason-chain grid
    (singles, every pair in both orders, every three-item chain of 軽い／暖かい・あったかい／色もいい／サイズもぴったり・ぴったり;
    し and ですし; 〜くて〜ので／から; 気に入ったので), the same chains after ありがとうございます。／そうですか。／うれしいです。 (singles,
    pairs, the common triples), and decision-first forms (これにします。軽いし、暖かいし). 気に入りました。これにします is out of the
    core and listed on its own (with ありがとうございます。／すごく); 軽いし、気に入りました。これにします stays rejected.
  - Important 4, applied: g-sugiru says すぎる "often" marks a problem and adds the casual praise use (かわいすぎる, おいしすぎる),
    in ja and en, which matches ハルト's かわいすぎる at the zoo (day6-aquarium).
  - Minor 1, applied: size_ask has a separate 袖 grid (prefixes ちょっと／少し／すみません／大きすぎます。…), 袖がちょっと／少し長いです,
    past forms 大きかったです／大きすぎました, ちょっと大きいですね。 before the size question, and 小さいのありますか without a particle.
    The Lは prefixes are dropped (no line shows it is an L before size_ok). The optional Sサイズ branch is not added: size_ok's
    "一つ下のM" answers a request for smaller, not for S specifically.
  - Minor 2, applied: try_on adds 着てもいいですか, 試着したいです; greet adds けど forms, 〜を探していて／探してて and 冬物の; a_see
    adds 魚がいっぱい／たくさん見える／いる.
  - Minor 3, applied: tag adds お召しになっていたコートは、袋にお入れしますね (reading pinned: kuromoji read お召し as おめしし);
    out_wear has her carry the old coat in the bag.
  - Minor 4, applied: arrive reads 今のコートは薄いし、もう古い。おとといの夜には初雪も降ったし、風邪が治ったばかりだから、暖かい
    コートがほしい。 fit_m reads 黒も、思ったより悪くない.
  - Minor 5, applied: お似合い pinned to the authored gloss "suiting (someone), becoming (お似合いです: it suits you)" (validate now
    warns "not in dictionary" for it, as for other authored glosses; noted in the header).
  - Minor 6, applied: g-shi says the listed points are good ones only or bad ones only, usually leaning the same way; the
    example tatoeba:76514 is replaced by tatoeba:78174 (旅行に行く暇もないし、また金もない。).
  - Minor 7, applied: walk_home reads 駅伝のコーンも、もう片付けられていた。
  - Minor 8, applied: the header no longer lists 入場券 as taught, and says 窓口／招待券／水槽／クラゲ are new to this player's deck
    (the aquarium path needs the day-6 zoo plan); the test header says the same.
  - Probed with the real dictionary (about 75 answers): all of the review's rejected answers now pass, except the ones kept out
    on purpose (bare はい at greet／try_on／size_ask, 大丈夫です at size_ask, bare ありがとうございます at decide, 袋に入れてお願いします,
    寒いし／せっかくなので、お願いします, 軽いし、気に入りました。これにします, サイズがちょっと袖が長いです, Lはちょっと大きいです, bare 見える).

**Final review fixes (2026-12-12):** senses pin コーン {1049630, sense 3} (traffic cone); wear_ask now accepts はい、じゃあ + the existing cores and タグ切ってもらえますか / タグ切ってください / タグ切っていただけますか; size_ask accepts 袖もちょっと長いです and 袖も少し長いです.
