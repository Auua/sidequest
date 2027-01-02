# Review: day169-umbrella

prompt: content/REVIEWING.md · input: review/day169-umbrella.md

No Gemini in Build 25: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station 朝 (ruling 2; C T). Mon 17 May, 八時: a sunny morning, but the forecast (news 169: sudden short heavy showers this week even after clear mornings, mostly in the afternoon; carry a 折りたたみ傘) made her walk instead of cycling; she left her 折りたたみ傘 in the 玄関; a downpour at the 北口. 24 nodes, 27 teach words, no variants (the player speaks polite only).
- Chosen: the station's 貸し傘 at the 改札's 窓口 (not a konbini ビニール傘): 保証金 一本五百円, paid back on return; return within 一週間 to the same window; started in April because ビニール傘 left on trains keep increasing and few are collected, so many are thrown away. The station 売店 sold its last ビニール傘. The umbrella: big, bright yellow (so it stands out from her own), a 「駅の貸し傘」 sticker on the handle. Trains about five minutes late (大雨のため); she reached the office barely wet.
- Targets (every profile, no variants):
  - g-tame-genin: announce (大雨のため、電車に五分ほどの遅れが出ております), announce2 (雨のため、ホームの床が滑りやすくなっております). Station announcements, the register the note names; new vs day118 (a news item, a cleaning leaflet, the rubbish notice).
  - g-ippou-da: ekiin_why (置き忘れられるビニール傘が、増える一方でして), queue (列は、長くなる一方だった). New vs day105 (work piling up, warmer days).
  - g-kanousei: think (夕方、雷雨になる可能性もある), ekiin_return (午後も、また降る可能性があるそうですから). New vs day108 (a report: users may increase).
- Etiquette: c_what option 3 (taking a ビニール傘 from the 傘立て, "I'll bring it back") → its owner, a 会社員の男性 (僕の傘なんです) → c_what_again (kiosk or window only).
- Typed: ask_q (borrowing an umbrella): 傘を／傘 (no particle) × 24 forms (借りたいんですが／けど／のですが, 借りられますか／借りれますか, お借りしたい／できますか, 貸してください／いただけますか／もらえませんか／ないでしょうか, 一本お願いします…), with optional reasons (傘を忘れてしまって、傘がないので、雨なので…), and the 貸し傘をお願いします family. Probe with the real JMdict: 49 answers (39 right, 10 wrong: はい, 傘, 傘を買いたいんですが, ビニール傘をください, 傘を返します, 傘を貸します, 傘を借りました…), 0 unexpected after adding the particle-less, お借りしたい, のですが, ないでしょうか and ほしい forms.
- Pins: 貸し傘 (authored gloss; not in JMdict), 柄 1508290 (え: handle; reading override え), 窓口 1401420, 遅れ 1422020, 列 1558330/1, 預かる 1544970/1. Readings: ビニール傘 びにーるがさ, 天気予報, 保証金 (merged), 小降り, 土砂降り, times and counts. 八時十分 could not be merged (read じゅうぶん), so the train line says いつもの電車.
- validate warnings kept: 貸し傘 and 五百円 (merged; authored gloss / a count), おかけいたす (ご迷惑をおかけいたします, split humble form), 返せる (in an option), and the day file's "station slot without away place" (the town station itself, as day 143).
- Sources: all authored (Tatoeba's にわか雨 sentences are past-tense narratives that do not fit).

## Claude review (2026-12-25)

Read in full in every profile; 高橋さん's Kansai is right; checked against canon (燃えるゴミ on Tuesdays, the navy umbrella of day 171, the demo of day 172 with nothing new on reception's screen) and news 169–170. No changes. Set `review: ai-checked`.
