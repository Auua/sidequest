# sidequest — grammar coverage map (N5–N3)

Status: planning doc for Builds 3 onwards (2026-12-19). Every N5–N3 grammar point in Anna's vault that is marked **shaky**, **learning** or **new** gets one home: a built quest that already teaches it (**covered**), the day where a scene introduces it (**planned**), or a review card only (**drill in review**). The month outlines' Target grammar columns follow this map from day 15 on (bold = new target).

## Source and scope
- `npm run vault-suggest -- --jlpt N5,N4,N3 --limit 400` and `npm run vocab-report` on 2026-12-19 (days 1–14 built), read through the build's vault index (ids below are the vault note ids).
- 369 points in scope: 50 covered by days 1–14, 319 unlinked (41 N5, 92 N4, 186 N3).
- Out of scope: the 49 N5–N3 points Anna marks **known** (vault-suggest skips them). A later build may still use them; they need no planned day.

## Rules
1. **Themes, not textbook order.** A point goes to the day whose scene needs it: hearsay with the rumour mill, written register in documents (reports, reviews, an etiquette article), honorifics with clients and his parents, casual endings in LINE chats, nostalgic ものだ with おばあちゃん.
2. **Level by month.** N5 and N4 by day 70, except six N4 points in Month 3: two the outlines already had there (謙譲語 on day 72, と言ってもいい on day 95) and four that need a specific speaker or scene (くださいます with his parents, 負けるな at the marathon, てやる with the neighbour's child, おじいちゃん's かい); N3 from Month 2 on, most of it in Months 3–4.
3. **At most three new targets a day.** Review of an earlier point is extra and unlimited; the outlines keep every earlier assignment that still fits as review (plain text).
4. **One planned day per point.** Its first planned day is where the quest must teach it (a grammar note with the `vault:` link); later rows reuse it.
5. **Existing fits kept.** Outline targets that already named a vault point keep it on that day; the only move is 〜によって (day 15 → day 17, so day 15 stays at three, and the bakery's "〜によって作られた" is a closer fit to the note's "by someone, for creative acts"). Two readings were made explicit: the plain "Vてくる／Vていく" on days 98, 105 and 118 is the change sense (春になってきた), so it maps to the （muutos） note, while day 25 keeps the direction sense; and "謙譲語 (no vault note)" in Month 3 maps to the vault's special humble verbs note.
6. **Drill in review** only when no slice-of-life scene can carry the point naturally (target < 5%).
7. **Status changes win.** Each week's build re-runs vault-suggest first; a point Anna has since marked known can give its slot to a weaker one, and a later day can take over a point a scene can't carry after all (record the move here).

## Counts
| Level | Covered (days 1–14) | Month 1 (15–35) | Month 2 (36–70) | Month 3 (71–105) | Month 4 (106–140) | Drill | Total |
|---|---|---|---|---|---|---|---|
| N5 | 27 | 23 | 18 | 0 | 0 | 0 | 68 |
| N4 | 20 | 40 | 46 | 6 | 0 | 0 | 112 |
| N3 | 3 | 0 | 39 | 79 | 67 | 1 | 189 |
| All | 50 | 63 | 103 | 85 | 67 | 1 | 369 |

Days 15–140: 72 days with three new targets, 48 with two, 6 with one, 0 with none (review only).

## Days 15–21: final targets (Build 3)
Tasks 6–21 teach these; each needs a grammar note with the `vault:` link so `vocab-report` lists it.

| Day | Quest | Target | How the scene carries it |
|---|---|---|---|
| 15 | `day15-incident` | N（物・事）が／はV受身形 (N4, shaky) | the data was deleted: データが消された／ログが上書きされた (agent unknown) |
| 15 | `day15-incident` | 普通形かどうか (N4, shaky) | checking whether the release caused it: リリースが原因かどうか確認する |
| 15 | `day15-report` | …のは N です (N4, shaky) | the report sentence: データを消したのは古いバッチ処理です |
| 16 | `day16-speech-ask` | V(辞書形/ない形)ようにしています (N4, shaky) | 部長 or 田中先輩 on keeping toasts short: 乾杯の挨拶は短くするようにしています |
| 16 | `day16-speech-ask` | 普通形＋んですが、～ (N4, new) | 部長 opens the request: ちょっとお願いがあるんですが |
| 16 | `day16-family-tickets` | まだVていません (N5, learning) | 母 in the family chat: 切符はまだ買っていない |
| 17 | `day17-kohai-mistake` | Vても／もし～たら／いくら～ても (N5, shaky) | advising 鈴木さん gently: 失敗してもだいじょうぶ／もし分からなかったら聞いてね |
| 17 | `day17-bakery` | N(raaka-aine)から作られます／造られます (N4, shaky) | the prize bread: 地元の小麦から作られています |
| 17 | `day17-bakery` | 〜によって (N4, learning) | the news line / the shop sign: 店主の〇〇さんによって作られたパン |
| 18 | `day18-birthday` | N（人）にあげます／もらいます (N5, learning) | who gave what: 部長に花をもらった／みんなでケーキをあげた |
| 18 | `day18-birthday` | N（行事・機会）に＋V（あげる・くれる・もらう） (N4, new) | the occasion: 誕生日プレゼントにマフラーをあげた |
| 18 | `day18-toast-practice` | S1が、S2 (N5, shaky) | the toast draft: 短いですが、一言ご挨拶いたします |
| 19 | `day19-bonenkai` | 普通形でしょう（↘） (N4, shaky) | tentative forecasts at the table: 部長も来るでしょう／明日は雪でしょう |
| 19 | `day19-bonenkai` | とても／あまり (N5, shaky) | declining drinks: あまり飲めません／とてもおいしいです |
| 19 | `day19-after` | 普通形でしょう？ (N5, shaky) | ハルト on LINE: 楽しかったでしょう？ |
| 20 | `day20-gift` | Vば〜ほど (N4, learning) | choosing the present: 考えれば考えるほど分からない |
| 20 | `day20-market` | N(音・におい・味・声・気)＋がする (N4, new) | the market stalls: いい匂いがする／鈴の音がする |
| 20 | `day20-market` | …たら、…た (N4, learning) | discovery past: 行ってみたら、すごい人だった |
| 21 | `day21-osoji-plan` | Nが必要だ・Nが要る (N4, new) | the cleaning list: ゴム手袋が要る／洗剤が必要だ |
| 21 | `day21-supermarket` | Nはどこですか／どちらですか (N5, new) | asking staff: 重曹はどこですか |
| 21 | `day21-haruto-call` | V(意向形)と思っています (N4, shaky) | Christmas plans with ハルト: イブはケーキを作ろうと思っています |

Carry-over grammar already in the outline rows (普通形と思います on day 18, 他動詞Vて-form あります on day 21) stays as review.

## Days 22–29: built (Build 4)
All 24 targets are taught (linked) by the planned quests. Six of them are taught only in romance quests (`profiles: [f-m]`), so the f-f, m-f and m-m profiles do not get them this week: ～ば and どこか／なにか (day24-plan), Vてくる／Vていく（suunta） and Vてよかった (day25-christmas), Vように (day26-thanks), Nにします (day27-haruto-lunch). A later all-profile scene should reuse each as a target.

## Drill in review
| Point | Level | Vault id | Reason |
|---|---|---|---|
| 普通形＋とみえる／とみえて | N3 | 普通形とみえる (nayttaa silta etta) | Narrative inference (〜とみえる): the game has no narrator, and spoken Japanese uses ようだ／らしい for the same idea, so a line with it would sound like a novel. Review card with a written example sentence instead. |

Points that lean on written register are planned on document slots, not drilled, and are the first candidates for drilling if the document turns out forced: 普通形である (day 92, the junior's probation review), 連用中止形 (day 92), 普通形＋のだ／なのである (day 120, the 忌み言葉 article), 普通形＋の（ん）ではないだろうか (day 105, the month-in-review note), そのため（に） (day 122, the fiscal-close summary).

## Plan by day
New targets only; each outline row adds its review points. Status is Anna's vault status on 2026-12-19.

| Day | Quest | Point | Level | Status | Vault id |
|---|---|---|---|---|---|
| 15 | `day15-incident` | N（物・事）が／はV受身形 | N4 | shaky | NがV受身 (asiasubjektin passiivi) |
| 15 | `day15-incident` | 普通形かどうか | N4 | shaky | 〜かどうか (jompikumpi, epavarmuus) |
| 15 | `day15-report` | …のは N です | N4 | shaky | ～のは Nです (korostusrakenne, cleft) |
| 16 | `day16-speech-ask` | V(辞書形/ない形)ようにしています | N4 | shaky | Vようにしています (tavakseen pyrkiminen) |
| 16 | `day16-speech-ask` | 普通形＋んですが、～ | N4 | new | ～んですが (johdanto pyyntöön tai kysymykseen) |
| 16 | `day16-family-tickets` | まだVていません | N5 | learning | まだ～ていません (ei ole vielä tehty) |
| 17 | `day17-kohai-mistake` | Vても／もし～たら／いくら～ても | N5 | shaky | Vても (vaikka) |
| 17 | `day17-bakery` | N(raaka-aine)から作られます／造られます | N4 | shaky | Nから作られます (raaka-aine) |
| 17 | `day17-bakery` | 〜によって | N4 | learning | 〜によって (tekijan merkitseminen, luova teko) |
| 18 | `day18-birthday` | N（人）にあげます／もらいます | N5 | learning | N (人) に あげます・もらいます |
| 18 | `day18-birthday` | N（行事・機会）に＋V（あげる・くれる・もらう） | N4 | new | N（tilaisuus）に (お祝いに, lahjan tarkoitus) |
| 18 | `day18-toast-practice` | S1が、S2 | N5 | shaky | S1が、S2 (mutta) |
| 19 | `day19-bonenkai` | 普通形でしょう（↘） | N4 | shaky | 普通形でしょう (todennakoisyys) |
| 19 | `day19-bonenkai` | とても／あまり | N5 | shaky | とても・あまり (hyvin, ei kovin) |
| 19 | `day19-after` | 普通形でしょう？ | N5 | shaky | 普通形でしょう？ (varmistus) |
| 20 | `day20-gift` | Vば〜ほど | N4 | learning | Vば〜ほど (mita enemman, sita) |
| 20 | `day20-market` | N(音・におい・味・声・気)＋がする | N4 | new | Nがする (aistimus, haju, aani, maku) |
| 20 | `day20-market` | …たら、…た | N4 | learning | ～たら、～た (odottamaton löytö) |
| 21 | `day21-osoji-plan` | Nが必要だ・Nが要る | N4 | new | Nが必要だ (tarvitaan jotain) |
| 21 | `day21-supermarket` | Nはどこですか／どちらですか | N5 | new | Nはどこですか・どちらですか (missä) |
| 21 | `day21-haruto-call` | V(意向形)と思っています | N4 | shaky | Vようと思っています (harkittu aikomus) |
| 22 | `day22-handover` | まだ＋肯定形（まだVています・まだadj） | N4 | new | まだ＋myönteinen (yhä, edelleen) |
| 22 | `day22-handover` | Vなくてはならない／Vなくてはいけない | N4 | learning | ～なくてはならない・～なくてはいけない (pakko, toinen muoto) |
| 22 | `day22-mama-call` | ～と | N4 | learning | ～と (aina kun, väistämätön seuraus) |
| 23 | `day23-sento` | Nを［määrä］ください | N5 | new | Nをください (pyynto saada jotain) |
| 23 | `day23-sento` | ～たら | N4 | learning | ～たら (jos, kun) |
| 23 | `day23-sento` | ～なら | N4 | learning | ～なら (jos kerran) |
| 24 | `day24-standup` | 「S」と言います／普通形と言いました | N5 | learning | 普通形と言います (lainaus) |
| 24 | `day24-plan` | ～ば | N4 | learning | ～ば (jos, ehto) |
| 24 | `day24-plan` | どこか／なにか | N5 | new | どこか・なにか (jokin paikka, jokin asia) |
| 25 | `day25-leave-on-time` | V(て-muoto)＋すみません／ごめんなさい | N4 | new | Vてすみません (anteeksi etta) |
| 25 | `day25-christmas` | Vてくる／Vていく（suunta） | N4 | learning | ～てくる・～ていく (liikkeen suunta) |
| 25 | `day25-christmas` | V(て-muoto)＋よかった | N4 | new | Vてよかった (onneksi, olen iloinen etta) |
| 26 | `day26-bug` | V(て-muoto)＋いた／いました | N4 | new | Vていた (oli tekemassa, tila menneessa) |
| 26 | `day26-bug` | V辞書形のに | N4 | new | Vのに (kayttotarkoitus, kulutus) |
| 26 | `day26-thanks` | V(potentiaali/ei-tahdonalainen)ように | N4 | shaky | Vように (jotta, niin etta) |
| 27 | `day27-osoji` | い-adj（～く）／な-adj・N（～に）します | N4 | new | ～くします・～にします (tahallinen muutos) |
| 27 | `day27-osoji` | Nが（Nは）ありました（発見） | N4 | new | ありました (löytämisen ta) |
| 27 | `day27-haruto-lunch` | Nにします | N5 | new | Nにします (valinta, paatos) |
| 28 | `day28-sato-away` | どのくらい／どのぐらい | N5 | new | どのくらい (kuinka kauan, kuinka paljon) |
| 28 | `day28-packing` | きっと／たぶん／もしかしたら | N4 | new | きっと・たぶん・もしかしたら (varmuusasteet) |
| 28 | `day28-mama-line` | いつ | N5 | new | いつ (milloin) |
| 29 | `day29-shigoto-osame` | お／ご＋V(ます-vartalo)／Nする＋ください | N4 | new | お～ください (kunnioittava pyynto) |
| 29 | `day29-shigoto-osame` | ご＋漢語（名詞・な-adj） | N4 | new | ご～ (kunnioittava etuliite, kango) |
| 29 | `day29-shigoto-osame` | ございます／でございます／よろしいでしょうか | N4 | new | 丁寧語 (ございます・でございます・よろしいでしょうか) |
| 30 | `day30-shinkansen` | Nに入ります・乗ります／Nを出ます・降ります | N5 | new | Nに入ります・Nを出ます (sisään ja ulos) |
| 30 | `day30-arrival` | 期間に回数 | N5 | shaky | Maara に Maara (toistuvuus) |
| 30 | `day30-shinkansen` | 今何時ですか／N（場所）は今何時ですか | N5 | new | 今何時ですか (kellonaika) |
| 31 | `day31-kaidashi` | Määrä＋も | N4 | new | Maara＋も (jopa, perati) |
| 31 | `day31-obaachan` | V(ます-vartalo)＋方 | N5 | new | Vます-vartalo＋方 (tapa tehda) |
| 31 | `day31-obaachan` | 疑問詞＋V（ば形）＋いいですか | N4 | new | 疑問詞＋Vばいいですか (neuvon kysyminen ば) |
| 32 | `day32-toshikoshi` | V(ます-vartalo)＋なさい | N4 | new | Vなさい (kasky, ohje) |
| 32 | `day32-toshikoshi` | 知っています／知りません | N5 | new | 知っています・知りません (tietää) |
| 32 | `day32-yoi-otoshi` | Sなあ（な） | N5 | new | Sなあ (tunteen huudahdus) |
| 33 | `day33-osechi` | Nも | N5 | new | Nも (myos, sama patee) |
| 33 | `day33-osechi` | 名前＋ちゃん／くん | N5 | new | ～ちゃん・～くん |
| 33 | `day33-hatsumode` | Nは～と読みます／～と書きます | N4 | new | ～と読みます・～と書きます (lukutapa ja kirjoitustapa) |
| 34 | `day34-cousin` | V(辞書形)＋必要がある／必要はない | N4 | new | Vる必要がある (on tarpeen tehda) |
| 34 | `day34-cousin` | Vて-form みます | N4 | new | Vてみます (kokeilla tehda) |
| 34 | `day34-hatsuuri` | Nでも | N4 | new | Nでも (vaikkapa, esimerkiksi) |
| 35 | `day35-goodbye` | そうですか（↘） | N5 | new | そうですか (ahaa, uuden tiedon kuittaus) |
| 35 | `day35-back` | そうですね | N5 | new | そうですね (myötäily, samaa mieltä) |
| 35 | `day35-back` | Vて-form 来ます | N4 | new | Vてきます (kaynti ja paluu) |
| 36 | `day36-shigoto-hajime` | お～する | N3 | new | お～する (nöyrä oma teko) |
| 36 | `day36-omiyage` | V(辞書形)ために／Nのために | N4 | new | Vために・Nのために (tarkoitusta varten) |
| 36 | `day36-omiyage` | 何（なん／なに） | N5 | new | なん・なに (mikä, ääntämisero) |
| 37 | `day37-goals` | V辞書形／ないことにする・ことにしている | N3 | new | ことにする・ことにしている (oma paatos) |
| 37 | `day37-gym` | Vてもかまいません／かまわない | N4 | new | ～てもかまいません (saa tehdä, ei haittaa) |
| 37 | `day37-gym` | V(辞書形)／V(ない)＋こと | N3 | new | V辞書形・ないこと (ohje, saanto) |
| 38 | `day38-kickoff` | お～になる | N3 | new | お～になる (kunnioittava toisen teko) |
| 38 | `day38-kickoff` | V受身形（尊敬語として） | N4 | new | V(ら)れる (kunnioittava muoto, 尊敬語) |
| 38 | `day38-kickoff` | いらっしゃる・召し上がる・おっしゃる・なさる・ご覧になる・ご存じだ・くださる | N4 | new | 特別尊敬語 (erityiset kunnioittavat verbit) |
| 39 | `day39-requirements` | 普通形場合は／Nの場合は | N4 | new | 〜場合は (siina tapauksessa etta) |
| 39 | `day39-requirements` | N＋について／についての | N3 | new | ～について (aiheesta) |
| 39 | `day39-friends-invite` | 普通形そうです（伝聞） | N4 | new | 普通形そうです (kuulopuhe) |
| 40 | `day40-delay` | V(ます-vartalo)／い-adj(〜そい)／な-adj[な]＋そうです | N4 | new | V・adjそうです (ulkonaon perusteella) |
| 40 | `day40-delay` | 普通形（な・の）＋せいで／せいだ | N3 | new | せいで・せいだ (kielteinen syy) |
| 40 | `day40-kohai-solo` | 〜てもらえませんか・〜ていただけませんか・〜てもらえないでしょうか・〜ていただけないでしょうか | N3 | new | てもらえませんか・ていただけないでしょうか (kohtelias pyyntoperhe) |
| 41 | `day41-laundry` | V(辞書形)／N＋だけで | N4 | new | Vだけで (pelkastaan tekemalla) |
| 41 | `day41-friends` | 普通形ようです | N4 | new | 普通形ようです (havaintoon perustuva paattely) |
| 41 | `day41-friends` | Nみたいだ・Nみたいな～・Nみたいに… | N3 | new | ～みたいだ・～みたいな・～みたいに (puhekielinen vertailu) |
| 42 | `day42-oshiruko` | Adj-vartalo＋さ | N4 | new | Adjさ (adjektiivista substantiivi) |
| 42 | `day42-cut-finger` | 普通形のに（konjunktio） | N4 | new | 普通形のに (vaikka, pettymys) |
| 42 | `day42-short-replies` | 普通形かな | N3 | new | 普通形かな (itselle esitetty pohdinta) |
| 43 | `day43-cousin-photos` | Nらしい〜・Nらしくない | N3 | new | ～らしい (tyypillisyys) |
| 43 | `day43-famires` | 普通形はずです | N4 | new | 普通形はずです (varma odotus) |
| 43 | `day43-famires` | 普通形＋わけではない（必ずしも〜わけではない） | N3 | new | 普通形わけではない (ei tarkoita etta aina) |
| 44 | `day44-tanaka-lunch` | V(た形)らどう？／たら？ | N3 | new | Vたら［どう］？ (ehdotus) |
| 44 | `day44-tanaka-lunch` | V(辞書形)＋といい／V(た)＋らいい（のに・なあ） | N3 | new | Vといい・Vたらいい (toivottavasti, kannattaisi) |
| 44 | `day44-client-mail` | 普通形（な-adj/N な）＋のでしょうか | N3 | new | 普通形のでしょうか (kohtelias kysymys) |
| 45 | `day45-back-pain` | V(ます-vartalo)やすい／にくい | N4 | new | Vやすい・Vにくい (helppo, vaikea) |
| 45 | `day45-back-pain` | V(ます-vartalo)＋づらい | N4 | new | Vづらい (vaikea, epamukava) |
| 45 | `day45-back-pain` | V(ます-vartalo)／N＋気味（ぎみ） | N3 | new | ～気味 (hieman, taipumus) |
| 46 | `day46-make-up` | V(ば-muoto)＋よかった | N3 | new | Vばよかった (olisi pitanyt) |
| 46 | `day46-make-up` | ～ば～のに | N3 | new | ～ば～のに (kunpa, harmittelu) |
| 46 | `day46-appraisal-sheet` | V(辞書形/ている/た形)ところです | N4 | new | Vところです (kolme vaihetta) |
| 47 | `day47-appraisal` | V(辞書形/ない形)ように言う／注意する／伝える／頼む | N3 | new | Vようにいう・注意する・伝える・頼む (epasuora kehotus) |
| 47 | `day47-appraisal` | Nとして | N3 | new | ～として (roolissa, ominaisuudessa) |
| 47 | `day47-appraisal` | N1（人）はN2（人）にV受身形 | N4 | new | N1はN2にV受身 (suora passiivi) |
| 48 | `day48-phone-plan` | 普通形＋とは限らない | N3 | new | ～とは限らない (ei valttamatta) |
| 48 | `day48-phone-plan` | とても＋V(可能)ない／Nではない | N3 | new | とても～ない (ei mitenkaan) |
| 48 | `day48-grandma-video` | 普通形（N の／な-adj な）＋ように見える | N3 | new | ～ように見える (nayttaa silta etta) |
| 49 | `day49-drill` | N1はN2（場所）です | N5 | new | N1はN2（場所）です (sijainti) |
| 49 | `day49-drill` | V（辞書形）まで、…／V（辞書形）までに、… | N4 | new | V辞書形まで・までに (verbilause aikarajana) |
| 49 | `day49-new-neighbour` | V普通形／Nの＋ように（、〜） | N4 | new | 普通形ように (kuten, niin kuin) |
| 50 | `day50-crunch` | 〜（さ）せてもらえませんか・〜（さ）せていただけないでしょうか | N3 | new | させてもらえませんか family (kausatiivinen kohtelias pyynto) |
| 50 | `day50-crunch` | Vなくちゃ／Vなきゃ［いけない］ | N3 | new | ～なくちゃ・～なきゃ (puhekielinen pakko) |
| 50 | `day50-konbini-late` | V使役形＋てください／ていただけませんか | N4 | new | させてください・させていただけませんか (lupa itselle) |
| 51 | `day51-kohai-overwork` | N1（人）にN2をV他動詞の使役形 | N4 | new | NにNを V(さ)せる (kausatiivi transitiiviverbillä) |
| 51 | `day51-kohai-overwork` | V(て)いる／N＋場合じゃない／場合ではない | N3 | new | Vている場合じゃない (nyt ei ole aika) |
| 51 | `day51-eyes` | V(て)／Adjくて／な-adjで＋しょうがない／しかたがない | N3 | new | ～てしょうがない・てしかたがない (sietamattoman) |
| 52 | `day52-demo` | …だけだ／［ただ］…だけでいい | N3 | new | ～だけだ・ただ～だけでいい (vain se riittää) |
| 52 | `day52-trip-plan` | ～って（引用・主題） | N3 | new | ～って (puhekielinen to, topiikki) |
| 52 | `day52-demo` | Nは（場所で）どうでしょうか | N4 | new | Nはどうでしょうか (kohtelias tiedustelu) |
| 53 | `day53-sato-slip` | V(ない-muoto)＋うちに | N3 | new | ～ないうちに (ennen kuin) |
| 53 | `day53-ryokan-call` | Nはありませんか | N5 | new | Nはありませんか (onko teillä, kohtelias kysely) |
| 53 | `day53-sato-slip` | N1（目下・動物・植物）にN2をやります | N4 | new | N1にN2をやります (antaa alaspäin) |
| 54 | `day54-milestone` | 普通形（な・の）＋おかげで／おかげだ | N3 | new | おかげで・おかげだ (myonteinen syy) |
| 54 | `day54-packing` | 疑問詞＋（partikkeli）＋も＋kielto | N5 | new | 疑問詞＋も＋ない (ei mitaan, ei kukaan) |
| 54 | `day54-packing` | N（ajankohta）＋ごろ | N4 | new | N（aika）ごろ (noin, aikoihin) |
| 55 | `day55-train` | N（通過点）を＋移動動詞 | N4 | new | Nを (kulkureitti, läpi ja yli) |
| 55 | `day55-ryokan` | Vなくてもかまいません／かまわない | N4 | new | ～なくてもかまいません (ei tarvitse, ei haittaa) |
| 55 | `day55-kaiseki` | V(ます-vartalo)＋たて | N3 | new | Vたて (juuri tehty) |
| 56 | `day56-ski` | V(ます-vartalo)＋出す・始める・終わる・続ける・忘れる・合う・換える | N3 | new | Vます-vartalo＋出す・始める・終わる・続ける・忘れる・合う (yhdysverbit) |
| 56 | `day56-souvenirs` | N1は N2で有名だ | N3 | new | Nは～で有名 (tunnettu jostakin) |
| 56 | `day56-souvenirs` | N＋か何か | N3 | new | ～か何か (tai jotain) |
| 57 | `day57-souvenirs-office` | Vた形ばかりです | N4 | new | Vたばかりです (juuri askettain) |
| 57 | `day57-retro` | V(て-form)ばかりいる・Nばかり V(ている) | N3 | new | ～てばかりいる・～ばかり～ている (liiallinen keskittyminen) |
| 57 | `day57-retro` | …のは…からだ／からです | N3 | new | ～のは～からだ (syy predikaattina) |
| 58 | `day58-city-hall` | N＋で／に／へ／から／まで＋は | N4 | new | N＋partikkeli＋は (kontrasti ja aihe, では・には・へは) |
| 58 | `day58-bank` | N1は～が、N2は～ | N4 | new | Nは～が、Nは～ (kontrastin は) |
| 58 | `day58-city-hall` | 文＋か | N5 | new | Sか (kysymyspartikkeli) |
| 59 | `day59-dentist` | Nが | N5 | new | Nが (subjektipartikkeli, uusi tieto) |
| 59 | `day59-kohai-thanks` | S1けど／けれど（も）、S2 | N5 | new | S1けど、S2 (mutta, puhekielinen) |
| 59 | `day59-dentist` | V1（ない形）ないで、V2 | N4 | new | Vないで、V2 (sen sijaan että) |
| 60 | `day60-gift-mama` | N1はN2じゃありません／ではありません | N5 | new | Nじゃありません (kielteinen kopula) |
| 60 | `day60-ume-plan` | N1（場所）でN2（イベント）があります | N4 | new | N1（場所）でN2があります (tapahtuma järjestetään) |
| 60 | `day60-gift-mama` | 疑問詞＋普通形＋か | N4 | new | 疑問詞＋か (upotettu kysymys) |
| 61 | `day61-ehomaki` | V(ます-vartalo)＋ますように／Vように祈る | N3 | new | Vますように (toive, kunpa) |
| 61 | `day61-ehomaki` | Vて＋くださいませんか | N4 | new | Vてくださいませんか (erittäin kohtelias pyyntö) |
| 61 | `day61-nomikai` | ご注文は？ | N5 | new | ご注文は (mitä saisi olla) |
| 62 | `day62-tourist` | 「語／文」は～語で何ですか | N5 | new | 「Sana」は～語で何ですか (miten sanotaan kielellä) |
| 62 | `day62-tourist` | お国はどちらですか | N5 | new | お国はどちらですか (mistä maasta) |
| 62 | `day62-tourist` | N＋で／に／へ／から＋も | N4 | new | N＋partikkeli＋も (にも・でも・へも) |
| 63 | `day63-parents-hint` | N／Vのようだ・Nのような～・Nのように… | N3 | new | ～のようだ・～のような・～のように (vertailu, esimerkki) |
| 63 | `day63-ume` | Adj-vartalo＋がり（屋） | N4 | new | Adj-vartalo＋がり (taipumus, luonteenpiirre) |
| 63 | `day63-parents-hint` | 普通形＋と聞いた／と聞きました | N4 | new | 普通形と聞きました (kuulin etta) |
| 64 | `day64-new-project` | N（人）を＋自動詞の使役形 | N4 | new | Nを V(さ)せる (kausatiivi intransitiiviverbillä) |
| 64 | `day64-new-project` | V(ます-vartalo) → N（連用形名詞） | N4 | new | ます-vartalo substantiivina (連用形名詞) |
| 64 | `day64-parents-line` | V(ない-muoto)＋といけない | N5 | new | Vないといけない (taytyy) |
| 65 | `day65-ehomaki-pickup` | Nの（＝Nのもの） | N5 | new | Nの (omistuspronomini, kenen oma) |
| 65 | `day65-mama-birthday` | 普通形 | N5 | learning | 普通形 (puhekielinen perusmuoto) |
| 66 | `day66-mamemaki` | S1。ところが、S2。 | N3 | new | ところが (mutta yllattaen) |
| 66 | `day66-mamemaki` | Nをします | N5 | new | Nをします (substantiivi + します) |
| 66 | `day66-ehomaki-office` | 普通形＋と言われている | N4 | new | 普通形と言われている (sanotaan etta, yleinen kasitys) |
| 67 | `day67-chocolate` | どれ | N5 | new | どれ (mikä niistä) |
| 67 | `day67-chocolate` | い-adj（～く）／な-adj（～に）＋V | N4 | new | Adjく・Adjに＋V (adjektiivi adverbina) |
| 68 | `day68-hay-fever` | Määrä＋おきに | N4 | new | ～おきに (valein, joka toinen) |
| 68 | `day68-tanaka-tips` | 普通形＋じゃないか／ではないか | N4 | new | 普通形じゃないか (eiko olekin, huomautus) |
| 68 | `day68-tanaka-tips` | 普通形＋よね | N4 | new | 普通形よね (varmistava loppupartikkeli) |
| 69 | `day69-ingredients` | いくつ | N5 | new | いくつ (kuinka monta) |
| 69 | `day69-handmade` | V／A より V／A ほうが… | N4 | new | ～より～ほうが (tekojen vertailu) |
| 69 | `day69-wrapping` | Nに／な-adjに／い-adjく＋見える | N4 | new | Nに見える・Adjく見える (nayttaa joltakin) |
| 70 | `day70-visit-plan` | V(て-muoto→ちゃ／じゃ)いけない | N5 | new | ～ちゃいけない・じゃいけない (puhekielinen kielto) |
| 70 | `day70-visit-plan` | それ（文脈指示） | N4 | new | それ (viittaus juuri sanottuun) |
| 70 | `day70-sato-temiyage` | 普通形＋かしら | N4 | new | Sかしら (pohdinta, feminiininen) |
| 71 | `day71-change-request` | N＋に対して／に対する／普通形のに対して | N3 | new | ～に対して (kohtaan, vastakohtana) |
| 71 | `day71-change-request` | 普通形／Nの＋代わりに | N3 | new | ～代わりに (sen sijaan, vastineeksi) |
| 72 | `day72-keigo-coach` | 参る・申す・いたす・いただく・伺う・拝見する・おる・存じる | N4 | new | 特別謙譲語 (erityiset nöyrät verbit) |
| 72 | `day72-keigo-coach` | N／V辞書形の＋に慣れる | N3 | new | Nに慣れる (tottua) |
| 72 | `day72-keigo-coach` | ～ちゃう・～とく・～てる | N3 | new | ～ちゃう・～とく・～てる (puhekieliset supistumat) |
| 73 | `day73-outfit` | どんなに＋Vても／Adjくても | N3 | new | どんなに～ても (kuinka paljon tahansa) |
| 73 | `day73-team-chocolate` | 普通形（N/な-adj だ voi pudota）＋といっても | N3 | new | ～といっても (vaikka sanotaankin) |
| 73 | `day73-outfit` | N／V(ます-vartalo)／Adj-vartalo＋っぽい | N3 | new | ～っぽい (-mainen, taipuvainen) |
| 74 | `day74-rehearsal` | V(辞書形)＋つもりで／Vた＋つもりで | N3 | new | Vるつもりで (aikomuksella) |
| 74 | `day74-rehearsal` | NをNと言う・Nという～ | N3 | new | ～を～と言う・～という～ (nimeaminen) |
| 74 | `day74-errands` | Määrä／N＋ずつ | N3 | new | Nずつ (kukin, kerrallaan) |
| 75 | `day75-leave-early` | 普通形＋もの／もんだから | N3 | new | もの・もんだから (perusteleva syy) |
| 75 | `day75-mama-advice` | V(辞書形)＋ことはない | N3 | new | Vことはない (ei tarvitse) |
| 76 | `day76-parents` | いくら＋Vても／Adjくても | N3 | new | いくら～ても (vaikka kuinka paljon) |
| 76 | `day76-parents` | Vて-form くださいます | N4 | new | てくださいます (kunnioittava anto) |
| 76 | `day76-dinner` | お＋（ます-vartalo）＋です | N3 | new | お～です (kevyt sonkeigo) |
| 77 | `day77-valentine` | V(ます-vartalo)／Adj／N＋ながらも | N3 | new | ～ながらも (vaikka, kirjallinen myonnytys) |
| 77 | `day77-thanks-message` | V（ます形）＋まして | N3 | new | ～まして (kohtelias て-muoto) |
| 78 | `day78-receipts` | V辞書形ことがある・こともある | N3 | new | Vことがある・こともある (satunnainen poikkeus) |
| 78 | `day78-rumour` | 普通形らしい（伝聞・推量） | N3 | new | 普通形らしい (kuulopuhe, paattely) |
| 78 | `day78-rumour` | 普通形（の）＋んだって？ | N3 | new | 普通形んだって？ (puhekielinen kuulopuhe) |
| 79 | `day79-review-junior` | V(ます-vartalo)＋直す | N3 | new | Vます-vartalo＋直す (tehda uudelleen) |
| 79 | `day79-review-junior` | V(ます-vartalo)＋っぱなし | N3 | new | ～っぱなし (huolimattomuus, unohdus) |
| 80 | `day80-lost-property` | V(た形)ところに／で | N3 | new | Vたところに・で (juuri siina kohdassa) |
| 80 | `day80-lost-property` | あった／いた（huudahdus） | N3 | new | あった (loytamisen huudahdus) |
| 80 | `day80-yamaguchi-wind` | V(た形)まま・Nのまま | N3 | new | ～まま・～のまま (muuttumaton tila) |
| 81 | `day81-tax-office` | V辞書形＋ためには | N3 | new | Vためには (jotta voisi) |
| 81 | `day81-tax-office` | V(辞書形)＋には | N3 | new | Vるには (jotta, siihen etta) |
| 81 | `day81-tanaka-quiet` | 普通形（N の／な-adj な）＋ような気がする | N3 | new | 普通形ような気がする (tuntuu silta etta) |
| 82 | `day82-transfer` | 普通形という～ | N3 | new | 普通形という～ (raportoitu sisalto) |
| 82 | `day82-transfer` | V(て)＋もしょうがない／も仕方がない | N3 | new | Vてもしょうがない・ても仕方がない (turhaa, ei auta) |
| 82 | `day82-ramen` | Vつもりはない／Vつもりだった／Vたつもり | N3 | new | Vつもりはない・つもりだった・たつもり (kiistetty ja toteutumaton aikomus) |
| 83 | `day83-marathon` | V(辞書形)＋な | N4 | new | V辞書形な (jyrkka kielto) |
| 83 | `day83-haruto-cooks` | まるで＋普通形／Nの＋ようだ（みたいだ） | N3 | new | まるで～ようだ (aivan kuin) |
| 83 | `day83-haruto-cooks` | N／普通形＋だけでなく（〜も） | N3 | new | ～だけでなく (ei pelkastaan vaan myos) |
| 84 | `day84-hina-dolls` | N＋とは | N3 | new | ～とは (maaritelma, tarkoittaa) |
| 84 | `day84-neighbour-kid` | Vて-form やります | N4 | new | Vてやります (alaspain tehty teko) |
| 84 | `day84-neighbour-kid` | V(て-muoto)＋ごらん（なさい） | N3 | new | Vてごらん (kokeilepa) |
| 85 | `day85-farewell-organiser` | N/普通形とか、N/普通形とか（…すればいい） | N3 | new | ～とか～とか (epamuodollinen esimerkkilista) |
| 85 | `day85-farewell-organiser` | S1か、それとも S2か | N3 | new | AそれともB (vai) |
| 85 | `day85-masks` | N＋はもちろん（N も） | N3 | new | ～はもちろん (puhumattakaan) |
| 86 | `day86-cinema` | N＋向け（の／に） | N3 | new | N向け (jollekin suunnattu) |
| 86 | `day86-taxi` | V(ます-vartalo)＋そうもない／そうにない | N3 | new | Vそうもない・そうにない (tuskin) |
| 87 | `day87-collection` | いつ／どこ／何／だれ／どんなに＋ても | N3 | new | 疑問詞＋ても (mika tahansa, poikkeukseton) |
| 87 | `day87-collection` | NとのN・NでのN・NからのN・NまでのN・NへのN | N3 | new | との・での・からの・までの・への (partikkeli+no -ketju) |
| 88 | `day88-handover` | V(ます-vartalo)＋かける／かけの／かけだ | N3 | new | Vます-vartalo＋かける・かけ (keskeneraista) |
| 88 | `day88-yamaguchi-return` | つい＋V(て)しまう | N3 | new | ついVてしまう (vahingossa, tahattomasti) |
| 89 | `day89-beiju-invite` | 期間＋ぶり（に） | N3 | new | 期間＋ぶりに (pitkasta aikaa) |
| 89 | `day89-konbini` | N＋中（ちゅう／じゅう） | N3 | new | N中（ちゅう・じゅう） (aikana, koko) |
| 90 | `day90-farewell-gift` | Nほど〜はない・いない | N3 | new | ～ほど～はない・いない (superlatiivi) |
| 90 | `day90-bakery` | N/Vほど〜ない・ほどではない | N3 | new | ～ほど～ない・ほどではない (vertailu, ei niin) |
| 90 | `day90-haruto-walk` | 普通形（ている）＋うちに | N3 | new | 普通形うちに (ennen kuin liian myohaista) |
| 91 | `day91-moving-help` | N＋だらけ | N3 | new | Nだらけ (taynna, kauttaaltaan) |
| 91 | `day91-moving-help` | V(ます-vartalo)＋切れない | N3 | new | Vます-vartalo＋切れない (ei pysty kokonaan) |
| 91 | `day91-sato-tea` | V(ている)／Nのあいだ、…・あいだに、… | N3 | new | ～あいだ・～あいだに (kesto vs. hetki) |
| 92 | `day92-probation-review` | N（漢語）＋的（な／に） | N3 | new | N的 (-llinen, -mainen) |
| 92 | `day92-probation-review` | V(ます-vartalo)、〜／い-adj(くて→く)、〜（連用中止形） | N3 | new | 連用中止形 (kirjallinen luettelointi) |
| 92 | `day92-probation-review` | 普通形である | N3 | new | ～である (kirjallinen kopula) |
| 93 | `day93-speech-ask` | V(ば-muoto)＋いい | N3 | new | Vばいい (riittaa kun, pitaisi) |
| 93 | `day93-speech-ask` | V(た形)＋り（＋し）ない | N3 | new | Vたりしない (varovainen kielto) |
| 94 | `day94-hinamatsuri` | NというのはNのことだ・NというのはSということだ | N3 | new | ～というのは～のことだ・ということだ (maaritelma) |
| 95 | `day95-speech-draft` | V(ない-vartalo)ず［に］・V(ない-vartalo)ず、 | N3 | new | ～ず［に］・～ず (kirjallinen kielto) |
| 95 | `day95-speech-draft` | V(ない-vartalo)＋ずにはいられない | N3 | new | Vずにはいられない (ei voi olla tekematta) |
| 95 | `day95-speech-draft` | 普通形＋と言ってもいい／と言っても過言ではない | N4 | new | ～と言ってもいい (voisi sanoa) |
| 96 | `day96-farewell` | V(ます-vartalo)＋通す | N3 | new | Vます-vartalo＋通す (loppuun asti) |
| 96 | `day96-farewell` | V(ます-vartalo)＋込む | N3 | new | Vます-vartalo＋込む (sisaan, perusteellisesti) |
| 97 | `day97-beiju` | 普通形＋かい／疑問詞…だい | N4 | new | Sかい・Sだい (tuttavallinen kysymys) |
| 97 | `day97-beiju` | V(たい-vartalo)がる・がっている | N3 | new | ～たがる・～たがっている (toisen havaittu halu) |
| 97 | `day97-relatives` | Nなんか…・Nなんて…／普通形なんて… | N3 | new | ～なんか・～なんて (vahatteleva, yllattynyt korostus) |
| 98 | `day98-grandma-morning` | V(た-muoto)＋ものだ | N3 | new | Vたものだ (oli tapana) |
| 98 | `day98-grandma-morning` | Vてくる／Vていく（muutos） | N3 | new | ～てくる・～ていく (muutos ajassa) |
| 99 | `day99-mentor` | N＋にかわって／にかわり | N3 | new | ～にかわって・にかわり (jonkun puolesta, sijaan) |
| 99 | `day99-mentor` | V辞書形＋べきだ・べきではない | N3 | new | Vべきだ (pitaisi tehda, velvollisuus) |
| 100 | `day100-hanami-plan` | Nによって（変わる・違う） | N3 | new | ～によって (riippuen, vaihtelu) |
| 100 | `day100-hanami-plan` | 普通形＋とすれば／としたら／とすると | N3 | new | ～とすれば・としたら・とすると (oletetaan etta) |
| 101 | `day101-wedding-invite` | 普通形＋とのことだ／とのことです | N3 | new | 普通形とのことだ (kuulemma, viesti) |
| 102 | `day102-tanaka-last-week` | N／Vた＋きり（だ） | N3 | new | ～きり (vain, sen jalkeen ei) |
| 102 | `day102-tanaka-last-week` | V(ます-vartalo)＋ようがない／ようもない | N3 | new | Vようがない (ei ole keinoa) |
| 103 | `day103-timetable` | N／V(辞書形)＋ごとに | N3 | new | ～ごとに (joka, kunkin) |
| 103 | `day103-last-day` | 普通形（N の／な-adj な）＋くせに | N3 | new | ～くせに (vaikka, moittiva) |
| 104 | `day104-cafe-date` | 別に＋kielto | N3 | new | 別に～ない (ei erityisesti) |
| 104 | `day104-mama-call` | 普通形（た形）＋っけ？ | N3 | new | 普通形っけ？ (muistelu, unohdus) |
| 105 | `day105-white-day` | V(て形)＋さえ＋いれば・V(ます-vartalo)＋さえ＋すれば | N3 | new | Vさえ～ば (kunhan vain) |
| 105 | `day105-month-end` | V(辞書形)＋一方だ | N3 | new | ～一方だ (yha enemman) |
| 105 | `day105-month-end` | 普通形＋の（ん）ではないだろうか | N3 | new | 普通形のではないだろうか (varovainen oletus) |
| 106 | `day106-new-senior` | N＋によると／によれば | N3 | new | ～によると・によれば (jonkin mukaan) |
| 106 | `day106-tanaka-line` | 普通形の？（kysymys/selitys） | N3 | new | 普通形の？ (puhekielinen selittava kysymys) |
| 107 | `day107-detour` | V(て-muoto)＋からでないと／からでなければ | N3 | new | Vてからでないと (vasta kun ensin) |
| 107 | `day107-wedding-gift` | V(て)＋はいけないから／といけないから | N3 | new | Vてはいけないから (ettei vain) |
| 108 | `day108-year-end-report` | V(た形)結果・Nの結果 | N3 | new | Vた結果・Nの結果 (seuraus) |
| 108 | `day108-year-end-report` | N＋を中心に（して）／を中心とした | N3 | new | ～を中心に (keskittyen) |
| 108 | `day108-year-end-report` | 普通形＋可能性がある・可能性もある | N3 | new | 普通形可能性がある (on mahdollista etta) |
| 109 | `day109-hanami-plan` | V辞書形＋しかない | N3 | new | Vしかない (ei ole muuta vaihtoehtoa) |
| 109 | `day109-rules` | N＋に反して／に反する | N3 | new | ～に反して (vastoin) |
| 110 | `day110-haruto-plan` | 普通形んじゃない？ | N3 | new | 普通形んじゃない？ (pehmea arvaus) |
| 111 | `day111-day-trip` | V(辞書形／た)／Nの＋ついでに | N3 | new | ～ついでに (samalla kun) |
| 111 | `day111-temple` | N＋向き（の／だ） | N3 | new | N向き (jollekin sopiva) |
| 112 | `day112-new-neighbour-move` | あ～・そ～（文脈指示） | N3 | new | あ～・そ～ (tekstin sisainen viittaus) |
| 112 | `day112-new-neighbour-move` | 普通形ということだ | N3 | new | 普通形ということだ (muodollinen kuulopuhe, vahvistus) |
| 113 | `day113-dress` | X（普通形）ことは X が／けど | N3 | new | ～ことは～が (kylla mutta) |
| 113 | `day113-dress` | 普通形（N の／な-adj な）＋上（に） | N3 | new | ～上に (lisaksi, paalle paatteeksi) |
| 114 | `day114-new-senior-meet` | …ている（keskeytymätön tulos, elämänhistoria） | N3 | new | ～ている (elämänhistoria, saavutukset) |
| 114 | `day114-yamaguchi` | N／普通形＋と言うと | N3 | new | ～と言うと (kun puhutaan, tarkoitatko) |
| 115 | `day115-spot` | V／Aたり V／Aたりする（vaihtelu） | N3 | new | ～たり～たり (vaihtelu, epäsäännöllisyys) |
| 115 | `day115-team-hanami` | …でしょ／…だろ | N3 | new | でしょ・だろ (puhekielinen varmistus) |
| 116 | `day116-hanami-cleanup` | 普通形ということを／こと | N3 | new | 普通形ということを (raportoitu vaite objektina) |
| 117 | `day117-city-hall` | V(て)／N で＋済む／Vないで（ずに）済む | N3 | new | Vて済む・ないで済む (selvita pelkalla) |
| 117 | `day117-junior-plan` | V(た-muoto)／Nの＋上で | N3 | new | Vた上で (sen jalkeen kun, harkiten) |
| 118 | `day118-rain` | 普通形ため（に）／ためだ（原因・理由） | N3 | new | ～ため［に］・ためだ (syy, ei tarkoitus) |
| 118 | `day118-grandma` | めったに＋kielto | N3 | new | めったに～ない (harvoin) |
| 119 | `day119-wedding-prep` | つまり、普通形＋（って）いうことだ | N3 | new | つまり…（って）いうことだ (toisin sanoen) |
| 119 | `day119-speech-ask` | N＋さえ／でさえ | N3 | new | Nさえ・でさえ (jopa, edes) |
| 120 | `day120-wedding-words` | 決して＋普通形（ない形） | N3 | new | 決して～ない (ei missaan nimessa) |
| 120 | `day120-wedding-words` | 普通形＋のだ／なのだ／なのである | N3 | new | 普通形のだ (selittava toteamus, kirjallinen) |
| 121 | `day121-haruto-birthday-plan` | Vて-formほしい・Vないでほしい | N3 | new | てほしい・ないでほしい (toive toiselle) |
| 122 | `day122-fiscal-close` | そのため（に） | N3 | new | そのために (siksi, sita varten) |
| 122 | `day122-fiscal-close` | 普通形＋わけだ／わけである | N3 | new | 普通形わけだ (johtopaatos, siis) |
| 123 | `day123-april-fool` | 普通形（な-adj な／N の）＋わけがない／わけはない | N3 | new | 普通形わけがない (ei mitenkaan voi olla) |
| 123 | `day123-april-fool` | 普通形（N の／な-adj な）＋ふりをする | N3 | new | ～ふりをする (teeskennella) |
| 124 | `day124-new-hire-help` | N＋にとって | N3 | new | ～にとって (jonkun nakokulmasta) |
| 124 | `day124-new-hire-help` | V(ない-muoto)＋ことはない／こともない | N3 | new | Vないことはない (ei ole mahdotonta) |
| 125 | `day125-gift-shop` | N1も＋Vば／Adjければ＋N2も | N3 | new | ～も～ば～も (seka etta) |
| 125 | `day125-gift-shop` | 普通形／N＋にしても／にしろ／にせよ | N3 | new | ～にしても (vaikka olisikin) |
| 126 | `day126-laundry` | あんまり＋普通形＋から | N3 | new | あんまり～から (koska liikaa, puhekielinen) |
| 126 | `day126-mama-call` | だけど／だけれど（も） | N3 | new | だけど (mutta, lauseen alussa) |
| 127 | `day127-health-check-form` | V(ます-vartalo)／N＋がち | N3 | new | ～がち (taipumus, helposti) |
| 127 | `day127-welcome-party` | V(意向形)とする／としない | N3 | new | Vようとする (yrittaa, olla tekemaisillaan) |
| 128 | `day128-health-check` | Vている／Nの＋最中に／最中だ | N3 | new | ～最中に (keskella, parhaillaan) |
| 128 | `day128-new-hire-mistake` | V(て)＋も始まらない | N3 | new | Vても始まらない (turha tehda) |
| 129 | `day129-mentor-meeting` | V(よう-muoto)＋としない | N3 | new | Vようとしない (ei edes yrita) |
| 129 | `day129-mentor-meeting` | 普通形＋の（ん）ではないか | N3 | new | 普通形のではないか (paattelevä oletus) |
| 130 | `day130-message-card` | たとえ＋普通形（て形）＋も | N3 | new | たとえ～ても (vaikka kuinka) |
| 130 | `day130-message-card` | 普通形のだろうか | N3 | new | 普通形のだろうか (kirjallinen pohdiskeleva kysymys) |
| 131 | `day131-train-wedding` | 普通形だろう・普通形だろうと思う | N3 | new | 普通形だろう・だろうと思う (kirjallinen ennuste) |
| 132 | `day132-wedding` | V(ます-vartalo)＋がたい | N3 | new | Vます-vartalo＋がたい (vaikea tehda, henkisesti) |
| 132 | `day132-family-table` | 普通形はずがない／はずはない／はずだった | N3 | new | 普通形はずがない・はずだった (mahdottomuus ja toteutumaton odotus) |
| 133 | `day133-haruto-birthday` | V(た形)＋N（名詞修飾） | N3 | new | Vた＋N (kuvaileva mennyt maarite) |
| 133 | `day133-haruto-birthday` | 普通形／N＋ほど（＋myönteinen predikaatti） | N3 | new | ～ほど (aste, "niin paljon etta") |
| 134 | `day134-health-results` | N／V辞書形＋にしたがって／にしたがい | N3 | new | ～にしたがって (mukaisesti, sita mukaa) |
| 134 | `day134-health-results` | V(ない-muoto)＋と（。） | N3 | new | Vないと (taytyy, lyhennetty) |
| 135 | `day135-bicycle` | V辞書形ことは／が／を | N3 | new | ～ことは・が・を (yleistys ja arvottaminen) |
| 135 | `day135-new-hire-lunch` | N／疑問詞〜か＋は別として | N3 | new | ～は別として (lukuun ottamatta) |
| 136 | `day136-client-new-year` | N1より（も）むしろ N2 | N3 | new | AよりむしろB (pikemminkin) |
| 136 | `day136-bike-rules` | V(ます-vartalo)／な-adj／N＋ながら（myönnytys） | N3 | new | 普通形ながら (myonnytys, vaikka) |
| 137 | `day137-gw-plan` | だって、普通形＋もの・もん | N3 | new | だって～もん (puhekielinen perustelu) |
| 137 | `day137-tea` | Määrä＋は | N3 | new | Maara＋は (vahintaan) |
| 138 | `day138-new-senior-drink` | なぜなら（ば）、普通形＋からだ | N3 | new | なぜなら～からだ (koska, perustelu) |
| 138 | `day138-new-senior-drink` | V(た-muoto)／Adjくた＋って | N3 | new | ～たって (vaikka, puhekielinen) |
| 139 | `day139-flea-market` | 普通形＋くらいだ | N3 | new | 普通形くらい (siina maarin etta) |
| 139 | `day139-flea-market` | 普通形／N＋ばかりで（～ない） | N3 | new | ～ばかりで (vain, ei muuta) |
| 140 | `day140-cleaning` | V(ます-vartalo)＋上げる | N3 | new | Vます-vartalo＋上げる (saada valmiiksi) |
| 140 | `day140-haruto-nerves` | S＋ぞ | N3 | new | Sぞ (voimakas tuttavallinen loppupartikkeli) |

## Index by level
Every in-scope point, sorted by pattern within each level.

### N5 (68)

| Point | Status | Where | Vault id |
|---|---|---|---|
| 「S」と言います／普通形と言いました | learning | planned: day 24 (day24-standup) | 普通形と言います (lainaus) |
| 「語／文」は～語で何ですか | new | planned: day 62 (day62-tourist) | 「Sana」は～語で何ですか (miten sanotaan kielellä) |
| ～ている | shaky | covered: day2-leaving | ～ている (parhaillaan, tilan tulos) |
| N（位置） | shaky | covered: day7-100yen | Paikkasanat 上・下・前・後ろ |
| N（時間）までに | shaky | covered: day2-parcel, day3-estimate, day4-ticket-split, day5-bonenkai-signup, day8-release | N（aika）までに (määräaika) |
| N（場所）へ／N（乗り物）で／N（人）と | shaky | covered: day5-aquarium-plan, day6-train | Liikkumisen partikkelit (へ・で・と) |
| N（人）にあげます／もらいます | learning | planned: day 18 (day18-birthday) | N (人) に あげます・もらいます |
| N［の中］で［疑問詞］がいちばんadjですか | shaky | covered: day6-aquarium, day6-aquarium-dinner | Nの中でいちばん (superlatiivi) |
| N1はN2（場所）です | new | planned: day 49 (day49-drill) | N1はN2（場所）です (sijainti) |
| N1はN2じゃありません／ではありません | new | planned: day 60 (day60-gift-mama) | Nじゃありません (kielteinen kopula) |
| N1はN2より／N1とN2とどちらが／N1のほうが | shaky | covered: day2-date-plan, day3-ramen | N1はN2より (vertailu) |
| Nが | new | planned: day 59 (day59-dentist) | Nが (subjektipartikkeli, uusi tieto) |
| Nが好きです／上手です／わかります／あります | shaky | covered: day9-kohai-intro | Nが好きです・上手です (mieltymys, kyky, omistus) |
| Nにします | new | planned: day 27 (day27-haruto-lunch) | Nにします (valinta, paatos) |
| Nに入ります・乗ります／Nを出ます・降ります | new | planned: day 30 (day30-shinkansen) | Nに入ります・Nを出ます (sisään ja ulos) |
| Nの（＝Nのもの） | new | planned: day 65 (day65-ehomaki-pickup) | Nの (omistuspronomini, kenen oma) |
| Nはありませんか | new | planned: day 53 (day53-ryokan-call) | Nはありませんか (onko teillä, kohtelias kysely) |
| Nはどこですか／どちらですか | new | planned: day 21 (day21-supermarket) | Nはどこですか・どちらですか (missä) |
| Nも | new | planned: day 33 (day33-osechi) | Nも (myos, sama patee) |
| Nを［määrä］ください | new | planned: day 23 (day23-sento) | Nをください (pyynto saada jotain) |
| Nをします | new | planned: day 66 (day66-mamemaki) | Nをします (substantiivi + します) |
| S1が、S2 | shaky | planned: day 18 (day18-toast-practice) | S1が、S2 (mutta) |
| S1けど／けれど（も）、S2 | new | planned: day 59 (day59-kohai-thanks) | S1けど、S2 (mutta, puhekielinen) |
| Sなあ（な） | new | planned: day 32 (day32-yoi-otoshi) | Sなあ (tunteen huudahdus) |
| V(て-muoto→ちゃ／じゃ)いけない | new | planned: day 70 (day70-visit-plan) | ～ちゃいけない・じゃいけない (puhekielinen kielto) |
| V(ない-muoto)＋といけない | new | planned: day 64 (day64-parents-line) | Vないといけない (taytyy) |
| V(ます-vartalo)＋方 | new | planned: day 31 (day31-obaachan) | Vます-vartalo＋方 (tapa tehda) |
| V／adjとき | shaky | covered: day11-clinic | V・adjとき (silloin kun) |
| V1てから、V2 | shaky | covered: day4-ticket-split | Vてから、V2 (jälkeen) |
| Vてあげます／Vてもらいます／Vてくれます | learning | covered: day10-pair, day12-sato-soup, day14-sato-snow | Vてあげます・Vてもらいます・Vてくれます (teon antaminen) |
| Vても／もし～たら／いくら～ても | shaky | planned: day 17 (day17-kohai-mistake) | Vても (vaikka) |
| Vてもいいです／Vてはいけません | shaky | covered: day1-morning | Vても いいです・Vては いけません (lupa ja kielto) |
| Vないでください | shaky | covered: day11-pharmacy, day8-earthquake | Vないで ください (kielteinen pyyntö) |
| Vなくてもいいです | shaky | covered: day2-code-review, day3-ramen | Vなくても いいです (ei tarvitse) |
| Vなければなりません | shaky | covered: day11-call-in-sick | Vなければ なりません (velvollisuus) |
| V辞書形＋時間／約束／用事 | shaky | covered: day3-date | V辞書形+時間・約束・用事 (aika, sopimus, asia tehtäväksi) |
| V辞書形まえに／Nのまえに／期間まえに | shaky | covered: day2-leaving, day4-ticket-split, day7-nikujaga | Vまえに (ennen) |
| い-adj（～く）／な-adj・N（～に）なります | shaky | covered: day4-konbini-oden | ～くなります・～になります (muutos) |
| い-adj（～くて）／な-adj・N（～で） | shaky | covered: day14-sato-snow | Adjektiivien ja lauseiden yhdistäminen (くて・で) |
| いくつ | new | planned: day 69 (day69-ingredients) | いくつ (kuinka monta) |
| いつ | new | planned: day 28 (day28-mama-line) | いつ (milloin) |
| お国はどちらですか | new | planned: day 62 (day62-tourist) | お国はどちらですか (mistä maasta) |
| くれます | learning | covered: day12-sato-soup | くれます (joku antaa minulle) |
| ご注文は？ | new | planned: day 61 (day61-nomikai) | ご注文は (mitä saisi olla) |
| そうですか（↘） | new | planned: day 35 (day35-goodbye) | そうですか (ahaa, uuden tiedon kuittaus) |
| そうですね | new | planned: day 35 (day35-back) | そうですね (myötäily, samaa mieltä) |
| どうやって／どのN | shaky | covered: day5-aquarium-plan | どうやって・どの (miten, mikä näistä) |
| どこか／なにか | new | planned: day 24 (day24-plan) | どこか・なにか (jokin paikka, jokin asia) |
| とても／あまり | shaky | planned: day 19 (day19-bonenkai) | とても・あまり (hyvin, ei kovin) |
| どのくらい／どのぐらい | new | planned: day 28 (day28-sato-away) | どのくらい (kuinka kauan, kuinka paljon) |
| どれ | new | planned: day 67 (day67-chocolate) | どれ (mikä niistä) |
| なかなか／ぜひ | shaky | covered: day3-ramen | なかなか・ぜひ (ei helpolla, ehdottomasti) |
| まだVていません | learning | planned: day 16 (day16-family-tickets) | まだ～ていません (ei ole vielä tehty) |
| もうVました／まだです | shaky | covered: day8-release | もう Vました・まだです (jo tehty, ei vielä) |
| よく／だいたい／たくさん／少し／あまり／全然 | shaky | covered: day3-date | よく・だいたい・たくさん・少し・あまり・全然 (asteadverbit) |
| 何（なん／なに） | new | planned: day 36 (day36-omiyage) | なん・なに (mikä, ääntämisero) |
| 関係節 | shaky | covered: day6-aquarium, day6-aquarium-dinner | 関係節 (suhteellinen sivulause) |
| 期間に回数 | shaky | planned: day 30 (day30-arrival) | Maara に Maara (toistuvuus) |
| 疑問詞＋（partikkeli）＋も＋kielto | new | planned: day 54 (day54-packing) | 疑問詞＋も＋ない (ei mitaan, ei kukaan) |
| 今何時ですか／N（場所）は今何時ですか | new | planned: day 30 (day30-shinkansen) | 今何時ですか (kellonaika) |
| 数詞＋助数詞 | learning | covered: day1-super, day4-konbini-oden | Lukusanat ja luokittelijat |
| 知っています／知りません | new | planned: day 32 (day32-toshikoshi) | 知っています・知りません (tietää) |
| 普通形 | learning | planned: day 65 (day65-mama-birthday) | 普通形 (puhekielinen perusmuoto) |
| 普通形でしょう？ | shaky | planned: day 19 (day19-after) | 普通形でしょう？ (varmistus) |
| 普通形と思います | shaky | covered: day13-recovered, day6-aquarium-dinner | 普通形と思います (mielipide) |
| 普通形の疑問文と助詞の省略 | shaky | covered: day13-cafe, day13-konbini-bills, day7-mama-line | Puhekielen kysymykset ja partikkelien pudottaminen |
| 文＋か | new | planned: day 58 (day58-city-hall) | Sか (kysymyspartikkeli) |
| 名前＋ちゃん／くん | new | planned: day 33 (day33-osechi) | ～ちゃん・～くん |

### N4 (112)

| Point | Status | Where | Vault id |
|---|---|---|---|
| 〜と書いてあります・〜という意味です | shaky | covered: day7-100yen, day9-post-office | 〜と書いてあります・という意味です (kylttien selittaminen) |
| 〜によって | learning | planned: day 17 (day17-bakery) | 〜によって (tekijan merkitseminen, luova teko) |
| …たら、…た | learning | planned: day 20 (day20-market) | ～たら、～た (odottamaton löytö) |
| …と言っていました／…と伝える | learning | covered: day5-bonenkai-signup | ～と言っていました・～と伝える (välitetty viesti) |
| …のは N です | shaky | planned: day 15 (day15-report) | ～のは Nです (korostusrakenne, cleft) |
| ～たら | learning | planned: day 23 (day23-sento) | ～たら (jos, kun) |
| ～と | learning | planned: day 22 (day22-mama-call) | ～と (aina kun, väistämätön seuraus) |
| ～なら | learning | planned: day 23 (day23-sento) | ～なら (jos kerran) |
| ～ば | learning | planned: day 24 (day24-plan) | ～ば (jos, ehto) |
| Adj-vartalo＋がり（屋） | new | planned: day 63 (day63-ume) | Adj-vartalo＋がり (taipumus, luonteenpiirre) |
| Adj-vartalo＋さ | new | planned: day 42 (day42-oshiruko) | Adjさ (adjektiivista substantiivi) |
| Määrä＋おきに | new | planned: day 68 (day68-hay-fever) | ～おきに (valein, joka toinen) |
| Määrä＋も | new | planned: day 31 (day31-kaidashi) | Maara＋も (jopa, perati) |
| N（ajankohta）＋ごろ | new | planned: day 54 (day54-packing) | N（aika）ごろ (noin, aikoihin) |
| N(raaka-aine)から作られます／造られます | shaky | planned: day 17 (day17-bakery) | Nから作られます (raaka-aine) |
| N(音・におい・味・声・気)＋がする | new | planned: day 20 (day20-market) | Nがする (aistimus, haju, aani, maku) |
| N（行事・機会）に＋V（あげる・くれる・もらう） | new | planned: day 18 (day18-birthday) | N（tilaisuus）に (お祝いに, lahjan tarkoitus) |
| N（人）を＋自動詞の使役形 | new | planned: day 64 (day64-new-project) | Nを V(さ)せる (kausatiivi intransitiiviverbillä) |
| N（通過点）を＋移動動詞 | new | planned: day 55 (day55-train) | Nを (kulkureitti, läpi ja yli) |
| N（物・事）が／はV受身形 | shaky | planned: day 15 (day15-incident) | NがV受身 (asiasubjektin passiivi) |
| N＋で／に／へ／から／まで＋は | new | planned: day 58 (day58-city-hall) | N＋partikkeli＋は (kontrasti ja aihe, では・には・へは) |
| N＋で／に／へ／から＋も | new | planned: day 62 (day62-tourist) | N＋partikkeli＋も (にも・でも・へも) |
| N1（場所）でN2（イベント）があります | new | planned: day 60 (day60-ume-plan) | N1（場所）でN2があります (tapahtuma järjestetään) |
| N1（人）にN2をV他動詞の使役形 | new | planned: day 51 (day51-kohai-overwork) | NにNを V(さ)せる (kausatiivi transitiiviverbillä) |
| N1（人）はN2（人）にN3（N1の物・体の一部）をV受身形 | shaky | covered: day5-sato-burglary | N1はN2にN3をV受身 (omistajan passiivi) |
| N1（人）はN2（人）にV受身形 | new | planned: day 47 (day47-appraisal) | N1はN2にV受身 (suora passiivi) |
| N1（目下・動物・植物）にN2をやります | new | planned: day 53 (day53-sato-slip) | N1にN2をやります (antaa alaspäin) |
| N1は～が、N2は～ | new | planned: day 58 (day58-bank) | Nは～が、Nは～ (kontrastin は) |
| Nが（Nは）ありました（発見） | new | planned: day 27 (day27-osoji) | ありました (löytämisen ta) |
| Nが見えます／Nが聞こえます | shaky | covered: day14-clothes, day6-aquarium | 見えます・聞こえます (spontaani aisti) |
| Nが必要だ・Nが要る | new | planned: day 21 (day21-osoji-plan) | Nが必要だ (tarvitaan jotain) |
| Nでも | new | planned: day 34 (day34-hatsuuri) | Nでも (vaikkapa, esimerkiksi) |
| Nに／な-adjに／い-adjく＋見える | new | planned: day 69 (day69-wrapping) | Nに見える・Adjく見える (nayttaa joltakin) |
| Nは（場所で）どうでしょうか | new | planned: day 52 (day52-demo) | Nはどうでしょうか (kohtelias tiedustelu) |
| Nは～と読みます／～と書きます | new | planned: day 33 (day33-hatsumode) | ～と読みます・～と書きます (lukutapa ja kirjoitustapa) |
| V(potentiaali/ei-tahdonalainen)ように | shaky | planned: day 26 (day26-thanks) | Vように (jotta, niin etta) |
| V(potentiaali/普通形)ようになります | shaky | covered: day13-konbini-bills | Vようになります (kyvyn tai tilan muutos) |
| V(た形/ない形)ほうがいいです | shaky | covered: day10-sore-throat, day12-slack | Vたほうがいいです (kannattaisi tehda) |
| V(て-muoto)＋いた／いました | new | planned: day 26 (day26-bug) | Vていた (oli tekemassa, tila menneessa) |
| V(て-muoto)＋すみません／ごめんなさい | new | planned: day 25 (day25-leave-on-time) | Vてすみません (anteeksi etta) |
| V(て-muoto)＋よかった | new | planned: day 25 (day25-christmas) | Vてよかった (onneksi, olen iloinen etta) |
| V(ます-vartalo) → N（連用形名詞） | new | planned: day 64 (day64-new-project) | ます-vartalo substantiivina (連用形名詞) |
| V(ます-vartalo)／い-adj(〜そい)／な-adj[な]＋すぎます | new | covered: day14-clothes | Vすぎます (liikaa) |
| V(ます-vartalo)／い-adj(〜そい)／な-adj[な]＋そうです | new | planned: day 40 (day40-delay) | V・adjそうです (ulkonaon perusteella) |
| V(ます-vartalo)＋づらい | new | planned: day 45 (day45-back-pain) | Vづらい (vaikea, epamukava) |
| V(ます-vartalo)＋なさい | new | planned: day 32 (day32-toshikoshi) | Vなさい (kasky, ohje) |
| V(ます-vartalo)ながら | shaky | covered: day7-nikujaga | V(-ます)ながら (samalla kun) |
| V(ます-vartalo)やすい／にくい | new | planned: day 45 (day45-back-pain) | Vやすい・Vにくい (helppo, vaikea) |
| V(意向形)と思っています | shaky | planned: day 21 (day21-haruto-call) | Vようと思っています (harkittu aikomus) |
| V(辞書形)／N＋だけで | new | planned: day 41 (day41-laundry) | Vだけで (pelkastaan tekemalla) |
| V(辞書形)＋な | new | planned: day 83 (day83-marathon) | V辞書形な (jyrkka kielto) |
| V(辞書形)＋必要がある／必要はない | new | planned: day 34 (day34-cousin) | Vる必要がある (on tarpeen tehda) |
| V(辞書形)ために／Nのために | new | planned: day 36 (day36-omiyage) | Vために・Nのために (tarkoitusta varten) |
| V（辞書形）まで、…／V（辞書形）までに、… | new | planned: day 49 (day49-drill) | V辞書形まで・までに (verbilause aikarajana) |
| V(辞書形)予定です | shaky | covered: day3-family-line | V予定です (aikataulutettu suunnitelma) |
| V(辞書形/ている/た形)ところです | new | planned: day 46 (day46-appraisal-sheet) | Vところです (kolme vaihetta) |
| V(辞書形/ない形)ようにしています | shaky | planned: day 16 (day16-speech-ask) | Vようにしています (tavakseen pyrkiminen) |
| V(辞書形／可能形／ない形)＋ようにする | new | covered: day3-noise | Vようにする・ようにしてください (huolehtia etta) |
| V／A より V／A ほうが… | new | planned: day 69 (day69-handmade) | ～より～ほうが (tekojen vertailu) |
| V1（ない形）ないで、V2 | new | planned: day 59 (day59-dentist) | Vないで、V2 (sen sijaan että) |
| Vた形ばかりです | new | planned: day 57 (day57-souvenirs-office) | Vたばかりです (juuri askettain) |
| Vて-form おきます | learning | covered: day12-sato-soup, day14-water-heater, day3-family-line, day5-aquarium-plan, day5-bonenkai-signup, day8-earthquake | Vておきます (valmistelu etukateen) |
| Vて-form くださいます | new | planned: day 76 (day76-parents) | てくださいます (kunnioittava anto) |
| Vて-form しまいます | shaky | covered: day2-parcel, day3-noise | Vてしまいます (valitettavasti, loppuun asti) |
| Vて-form みます | new | planned: day 34 (day34-cousin) | Vてみます (kokeilla tehda) |
| Vて-form やります | new | planned: day 84 (day84-neighbour-kid) | Vてやります (alaspain tehty teko) |
| Vて-form 来ます | new | planned: day 35 (day35-back) | Vてきます (kaynti ja paluu) |
| Vて／Vないで（tapa, keino） | shaky | covered: day10-pair | Vて・Vないで (tapa, keino) |
| Vて＋くださいませんか | new | planned: day 61 (day61-ehomaki) | Vてくださいませんか (erittäin kohtelias pyyntö) |
| Vてくる／Vていく（suunta） | learning | planned: day 25 (day25-christmas) | ～てくる・～ていく (liikkeen suunta) |
| Vてもかまいません／かまわない | new | planned: day 37 (day37-gym) | ～てもかまいません (saa tehdä, ei haittaa) |
| Vなくてはならない／Vなくてはいけない | learning | planned: day 22 (day22-handover) | ～なくてはならない・～なくてはいけない (pakko, toinen muoto) |
| Vなくてもかまいません／かまわない | new | planned: day 55 (day55-ryokan) | ～なくてもかまいません (ei tarvitse, ei haittaa) |
| Vば〜ほど | learning | planned: day 20 (day20-gift) | Vば〜ほど (mita enemman, sita) |
| V使役形＋てください／ていただけませんか | new | planned: day 50 (day50-konbini-late) | させてください・させていただけませんか (lupa itselle) |
| V辞書形/Vた形/Nの＋とおりに | shaky | covered: day11-pharmacy, day7-nikujaga | 〜とおりに (juuri niin kuin) |
| V辞書形のに | new | planned: day 26 (day26-bug) | Vのに (kayttotarkoitus, kulutus) |
| V受身形（尊敬語として） | new | planned: day 38 (day38-kickoff) | V(ら)れる (kunnioittava muoto, 尊敬語) |
| V普通形／Nの＋ように（、〜） | new | planned: day 49 (day49-new-neighbour) | 普通形ように (kuten, niin kuin) |
| い-adj（～く）／な-adj・N（～に）します | new | planned: day 27 (day27-osoji) | ～くします・～にします (tahallinen muutos) |
| い-adj（～く）／な-adj（～に）＋V | new | planned: day 67 (day67-chocolate) | Adjく・Adjに＋V (adjektiivi adverbina) |
| いらっしゃる・召し上がる・おっしゃる・なさる・ご覧になる・ご存じだ・くださる | new | planned: day 38 (day38-kickoff) | 特別尊敬語 (erityiset kunnioittavat verbit) |
| お／ご＋V(ます-vartalo)／Nする＋ください | new | planned: day 29 (day29-shigoto-osame) | お～ください (kunnioittava pyynto) |
| きっと／たぶん／もしかしたら | new | planned: day 28 (day28-packing) | きっと・たぶん・もしかしたら (varmuusasteet) |
| ご＋漢語（名詞・な-adj） | new | planned: day 29 (day29-shigoto-osame) | ご～ (kunnioittava etuliite, kango) |
| ございます／でございます／よろしいでしょうか | new | planned: day 29 (day29-shigoto-osame) | 丁寧語 (ございます・でございます・よろしいでしょうか) |
| それ（文脈指示） | new | planned: day 70 (day70-visit-plan) | それ (viittaus juuri sanottuun) |
| まだ＋肯定形（まだVています・まだadj） | new | planned: day 22 (day22-handover) | まだ＋myönteinen (yhä, edelleen) |
| 疑問詞＋V（ば形）＋いいですか | new | planned: day 31 (day31-obaachan) | 疑問詞＋Vばいいですか (neuvon kysyminen ば) |
| 疑問詞＋Vたらいいですか | shaky | covered: day11-clinic | 疑問詞+たらいいですか (neuvon kysyminen) |
| 疑問詞＋普通形＋か | new | planned: day 60 (day60-gift-mama) | 疑問詞＋か (upotettu kysymys) |
| 参る・申す・いたす・いただく・伺う・拝見する・おる・存じる | new | planned: day 72 (day72-keigo-coach) | 特別謙譲語 (erityiset nöyrät verbit) |
| 自動詞（Nが V）・他動詞（Nを V） | learning | covered: day8-release | 自動詞と他動詞 (transitiivisuusparit) |
| 自動詞＋ている | learning | covered: day14-water-heater | 自動詞＋ている (jaljelle jaanyt tila) |
| 他動詞Vて-form あります | learning | covered: day14-water-heater | Vてあります (tarkoituksella tehty tila) |
| 普通形＋かい／疑問詞…だい | new | planned: day 97 (day97-beiju) | Sかい・Sだい (tuttavallinen kysymys) |
| 普通形＋かしら | new | planned: day 70 (day70-sato-temiyage) | Sかしら (pohdinta, feminiininen) |
| 普通形＋じゃないか／ではないか | new | planned: day 68 (day68-tanaka-tips) | 普通形じゃないか (eiko olekin, huomautus) |
| 普通形＋と言ってもいい／と言っても過言ではない | new | planned: day 95 (day95-speech-draft) | ～と言ってもいい (voisi sanoa) |
| 普通形＋と言われている | new | planned: day 66 (day66-ehomaki-office) | 普通形と言われている (sanotaan etta, yleinen kasitys) |
| 普通形＋と聞いた／と聞きました | new | planned: day 63 (day63-parents-hint) | 普通形と聞きました (kuulin etta) |
| 普通形＋よね | new | planned: day 68 (day68-tanaka-tips) | 普通形よね (varmistava loppupartikkeli) |
| 普通形＋んですが、～ | new | planned: day 16 (day16-speech-ask) | ～んですが (johdanto pyyntöön tai kysymykseen) |
| 普通形かどうか | shaky | planned: day 15 (day15-incident) | 〜かどうか (jompikumpi, epavarmuus) |
| 普通形かもしれません | shaky | covered: day3-estimate | Vかもしれません (saattaa olla etta) |
| 普通形し、普通形し | shaky | covered: day14-clothes | 普通形し、普通形し (perustelujen luettelointi) |
| 普通形そうです（伝聞） | new | planned: day 39 (day39-friends-invite) | 普通形そうです (kuulopuhe) |
| 普通形でしょう（↘） | shaky | planned: day 19 (day19-bonenkai) | 普通形でしょう (todennakoisyys) |
| 普通形のに（konjunktio） | new | planned: day 42 (day42-cut-finger) | 普通形のに (vaikka, pettymys) |
| 普通形はずです | new | planned: day 43 (day43-famires) | 普通形はずです (varma odotus) |
| 普通形ようです | new | planned: day 41 (day41-friends) | 普通形ようです (havaintoon perustuva paattely) |
| 普通形場合は／Nの場合は | new | planned: day 39 (day39-requirements) | 〜場合は (siina tapauksessa etta) |

### N3 (189)

| Point | Status | Where | Vault id |
|---|---|---|---|
| 〜（さ）せてもらえませんか・〜（さ）せていただけないでしょうか | new | planned: day 50 (day50-crunch) | させてもらえませんか family (kausatiivinen kohtelias pyynto) |
| 〜てもらえませんか・〜ていただけませんか・〜てもらえないでしょうか・〜ていただけないでしょうか | new | planned: day 40 (day40-kohai-solo) | てもらえませんか・ていただけないでしょうか (kohtelias pyyntoperhe) |
| …だけだ／［ただ］…だけでいい | new | planned: day 52 (day52-demo) | ～だけだ・ただ～だけでいい (vain se riittää) |
| …ている（keskeytymätön tulos, elämänhistoria） | new | planned: day 114 (day114-new-senior-meet) | ～ている (elämänhistoria, saavutukset) |
| …でしょ／…だろ | new | planned: day 115 (day115-team-hanami) | でしょ・だろ (puhekielinen varmistus) |
| …のは…からだ／からです | new | planned: day 57 (day57-retro) | ～のは～からだ (syy predikaattina) |
| ～ちゃう・～とく・～てる | new | planned: day 72 (day72-keigo-coach) | ～ちゃう・～とく・～てる (puhekieliset supistumat) |
| ～って（引用・主題） | new | planned: day 52 (day52-trip-plan) | ～って (puhekielinen to, topiikki) |
| ～ば～のに | new | planned: day 46 (day46-make-up) | ～ば～のに (kunpa, harmittelu) |
| Määrä／N＋ずつ | new | planned: day 74 (day74-errands) | Nずつ (kukin, kerrallaan) |
| Määrä＋は | new | planned: day 137 (day137-tea) | Maara＋は (vahintaan) |
| N（漢語）＋的（な／に） | new | planned: day 92 (day92-probation-review) | N的 (-llinen, -mainen) |
| N／V(ます-vartalo)／Adj-vartalo＋っぽい | new | planned: day 73 (day73-outfit) | ～っぽい (-mainen, taipuvainen) |
| N／V(辞書形)＋ごとに | new | planned: day 103 (day103-timetable) | ～ごとに (joka, kunkin) |
| N／Vた＋きり（だ） | new | planned: day 102 (day102-tanaka-last-week) | ～きり (vain, sen jalkeen ei) |
| N／Vのようだ・Nのような～・Nのように… | new | planned: day 63 (day63-parents-hint) | ～のようだ・～のような・～のように (vertailu, esimerkki) |
| N/Vほど〜ない・ほどではない | new | planned: day 90 (day90-bakery) | ～ほど～ない・ほどではない (vertailu, ei niin) |
| N／V辞書形＋にしたがって／にしたがい | new | planned: day 134 (day134-health-results) | ～にしたがって (mukaisesti, sita mukaa) |
| N／V辞書形の＋に慣れる | new | planned: day 72 (day72-keigo-coach) | Nに慣れる (tottua) |
| N／疑問詞〜か＋は別として | new | planned: day 135 (day135-new-hire-lunch) | ～は別として (lukuun ottamatta) |
| N／普通形＋だけでなく（〜も） | new | planned: day 83 (day83-haruto-cooks) | ～だけでなく (ei pelkastaan vaan myos) |
| N／普通形＋と言うと | new | planned: day 114 (day114-yamaguchi) | ～と言うと (kun puhutaan, tarkoitatko) |
| N/普通形とか、N/普通形とか（…すればいい） | new | planned: day 85 (day85-farewell-organiser) | ～とか～とか (epamuodollinen esimerkkilista) |
| N＋か何か | new | planned: day 56 (day56-souvenirs) | ～か何か (tai jotain) |
| N＋さえ／でさえ | new | planned: day 119 (day119-speech-ask) | Nさえ・でさえ (jopa, edes) |
| N＋だらけ | new | planned: day 91 (day91-moving-help) | Nだらけ (taynna, kauttaaltaan) |
| N＋とは | new | planned: day 84 (day84-hina-dolls) | ～とは (maaritelma, tarkoittaa) |
| N＋にかわって／にかわり | new | planned: day 99 (day99-mentor) | ～にかわって・にかわり (jonkun puolesta, sijaan) |
| N＋について／についての | new | planned: day 39 (day39-requirements) | ～について (aiheesta) |
| N＋にとって | new | planned: day 124 (day124-new-hire-help) | ～にとって (jonkun nakokulmasta) |
| N＋によると／によれば | new | planned: day 106 (day106-new-senior) | ～によると・によれば (jonkin mukaan) |
| N＋に対して／に対する／普通形のに対して | new | planned: day 71 (day71-change-request) | ～に対して (kohtaan, vastakohtana) |
| N＋に反して／に反する | new | planned: day 109 (day109-rules) | ～に反して (vastoin) |
| N＋はもちろん（N も） | new | planned: day 85 (day85-masks) | ～はもちろん (puhumattakaan) |
| N＋を中心に（して）／を中心とした | new | planned: day 108 (day108-year-end-report) | ～を中心に (keskittyen) |
| N＋向き（の／だ） | new | planned: day 111 (day111-temple) | N向き (jollekin sopiva) |
| N＋向け（の／に） | new | planned: day 86 (day86-cinema) | N向け (jollekin suunnattu) |
| N＋中（ちゅう／じゅう） | new | planned: day 89 (day89-konbini) | N中（ちゅう・じゅう） (aikana, koko) |
| N1は N2で有名だ | new | planned: day 56 (day56-souvenirs) | Nは～で有名 (tunnettu jostakin) |
| N1も＋Vば／Adjければ＋N2も | new | planned: day 125 (day125-gift-shop) | ～も～ば～も (seka etta) |
| N1より（も）むしろ N2 | new | planned: day 136 (day136-client-new-year) | AよりむしろB (pikemminkin) |
| NというのはNのことだ・NというのはSということだ | new | planned: day 94 (day94-hinamatsuri) | ～というのは～のことだ・ということだ (maaritelma) |
| Nとして | new | planned: day 47 (day47-appraisal) | ～として (roolissa, ominaisuudessa) |
| NとのN・NでのN・NからのN・NまでのN・NへのN | new | planned: day 87 (day87-collection) | との・での・からの・までの・への (partikkeli+no -ketju) |
| Nなんか…・Nなんて…／普通形なんて… | new | planned: day 97 (day97-relatives) | ～なんか・～なんて (vahatteleva, yllattynyt korostus) |
| Nによって（変わる・違う） | new | planned: day 100 (day100-hanami-plan) | ～によって (riippuen, vaihtelu) |
| Nほど〜はない・いない | new | planned: day 90 (day90-farewell-gift) | ～ほど～はない・いない (superlatiivi) |
| Nみたいだ・Nみたいな～・Nみたいに… | new | planned: day 41 (day41-friends) | ～みたいだ・～みたいな・～みたいに (puhekielinen vertailu) |
| Nらしい〜・Nらしくない | new | planned: day 43 (day43-cousin-photos) | ～らしい (tyypillisyys) |
| NをNと言う・Nという～ | new | planned: day 74 (day74-rehearsal) | ～を～と言う・～という～ (nimeaminen) |
| S＋ぞ | new | planned: day 140 (day140-haruto-nerves) | Sぞ (voimakas tuttavallinen loppupartikkeli) |
| S1。ところが、S2。 | new | planned: day 66 (day66-mamemaki) | ところが (mutta yllattaen) |
| S1か、それとも S2か | new | planned: day 85 (day85-farewell-organiser) | AそれともB (vai) |
| V(た-muoto)／Adjくた＋って | new | planned: day 138 (day138-new-senior-drink) | ～たって (vaikka, puhekielinen) |
| V(た-muoto)／Nの＋上で | new | planned: day 117 (day117-junior-plan) | Vた上で (sen jalkeen kun, harkiten) |
| V(た-muoto)＋ものだ | new | planned: day 98 (day98-grandma-morning) | Vたものだ (oli tapana) |
| V(たい-vartalo)がる・がっている | new | planned: day 97 (day97-beiju) | ～たがる・～たがっている (toisen havaittu halu) |
| V(た形)＋N（名詞修飾） | new | planned: day 133 (day133-haruto-birthday) | Vた＋N (kuvaileva mennyt maarite) |
| V(た形)＋り（＋し）ない | new | planned: day 93 (day93-speech-ask) | Vたりしない (varovainen kielto) |
| V(た形)ところに／で | new | planned: day 80 (day80-lost-property) | Vたところに・で (juuri siina kohdassa) |
| V(た形)まま・Nのまま | new | planned: day 80 (day80-yamaguchi-wind) | ～まま・～のまま (muuttumaton tila) |
| V(た形)らどう？／たら？ | new | planned: day 44 (day44-tanaka-lunch) | Vたら［どう］？ (ehdotus) |
| V(た形)結果・Nの結果 | new | planned: day 108 (day108-year-end-report) | Vた結果・Nの結果 (seuraus) |
| V(て-form)ばかりいる・Nばかり V(ている) | new | planned: day 57 (day57-retro) | ～てばかりいる・～ばかり～ている (liiallinen keskittyminen) |
| V(て-muoto)＋からでないと／からでなければ | new | planned: day 107 (day107-detour) | Vてからでないと (vasta kun ensin) |
| V(て-muoto)＋ごらん（なさい） | new | planned: day 84 (day84-neighbour-kid) | Vてごらん (kokeilepa) |
| V(て)／Adjくて／な-adjで＋しょうがない／しかたがない | new | planned: day 51 (day51-eyes) | ～てしょうがない・てしかたがない (sietamattoman) |
| V(て)／N で＋済む／Vないで（ずに）済む | new | planned: day 117 (day117-city-hall) | Vて済む・ないで済む (selvita pelkalla) |
| V(て)＋はいけないから／といけないから | new | planned: day 107 (day107-wedding-gift) | Vてはいけないから (ettei vain) |
| V(て)＋もしょうがない／も仕方がない | new | planned: day 82 (day82-transfer) | Vてもしょうがない・ても仕方がない (turhaa, ei auta) |
| V(て)＋も始まらない | new | planned: day 128 (day128-new-hire-mistake) | Vても始まらない (turha tehda) |
| V(て)いる／N＋場合じゃない／場合ではない | new | planned: day 51 (day51-kohai-overwork) | Vている場合じゃない (nyt ei ole aika) |
| V(ている)／Nのあいだ、…・あいだに、… | new | planned: day 91 (day91-sato-tea) | ～あいだ・～あいだに (kesto vs. hetki) |
| V(て形)＋さえ＋いれば・V(ます-vartalo)＋さえ＋すれば | new | planned: day 105 (day105-white-day) | Vさえ～ば (kunhan vain) |
| V(ない-muoto)＋うちに | new | planned: day 53 (day53-sato-slip) | ～ないうちに (ennen kuin) |
| V(ない-muoto)＋ことはない／こともない | new | planned: day 124 (day124-new-hire-help) | Vないことはない (ei ole mahdotonta) |
| V(ない-muoto)＋と（。） | new | planned: day 134 (day134-health-results) | Vないと (taytyy, lyhennetty) |
| V(ない-vartalo)＋ずにはいられない | new | planned: day 95 (day95-speech-draft) | Vずにはいられない (ei voi olla tekematta) |
| V(ない-vartalo)ず［に］・V(ない-vartalo)ず、 | new | planned: day 95 (day95-speech-draft) | ～ず［に］・～ず (kirjallinen kielto) |
| V(ば-muoto)＋いい | new | planned: day 93 (day93-speech-ask) | Vばいい (riittaa kun, pitaisi) |
| V(ば-muoto)＋よかった | new | planned: day 46 (day46-make-up) | Vばよかった (olisi pitanyt) |
| V(ます-vartalo)、〜／い-adj(くて→く)、〜（連用中止形） | new | planned: day 92 (day92-probation-review) | 連用中止形 (kirjallinen luettelointi) |
| V(ます-vartalo)／Adj／N＋ながらも | new | planned: day 77 (day77-valentine) | ～ながらも (vaikka, kirjallinen myonnytys) |
| V(ます-vartalo)／N＋がち | new | planned: day 127 (day127-health-check-form) | ～がち (taipumus, helposti) |
| V(ます-vartalo)／N＋気味（ぎみ） | new | planned: day 45 (day45-back-pain) | ～気味 (hieman, taipumus) |
| V(ます-vartalo)／な-adj／N＋ながら（myönnytys） | new | planned: day 136 (day136-bike-rules) | 普通形ながら (myonnytys, vaikka) |
| V(ます-vartalo)＋かける／かけの／かけだ | new | planned: day 88 (day88-handover) | Vます-vartalo＋かける・かけ (keskeneraista) |
| V(ます-vartalo)＋がたい | new | planned: day 132 (day132-wedding) | Vます-vartalo＋がたい (vaikea tehda, henkisesti) |
| V(ます-vartalo)＋そうもない／そうにない | new | planned: day 86 (day86-taxi) | Vそうもない・そうにない (tuskin) |
| V(ます-vartalo)＋たて | new | planned: day 55 (day55-kaiseki) | Vたて (juuri tehty) |
| V(ます-vartalo)＋っぱなし | new | planned: day 79 (day79-review-junior) | ～っぱなし (huolimattomuus, unohdus) |
| V(ます-vartalo)＋ますように／Vように祈る | new | planned: day 61 (day61-ehomaki) | Vますように (toive, kunpa) |
| V(ます-vartalo)＋ようがない／ようもない | new | planned: day 102 (day102-tanaka-last-week) | Vようがない (ei ole keinoa) |
| V(ます-vartalo)＋込む | new | planned: day 96 (day96-farewell) | Vます-vartalo＋込む (sisaan, perusteellisesti) |
| V(ます-vartalo)＋出す・始める・終わる・続ける・忘れる・合う・換える | new | planned: day 56 (day56-ski) | Vます-vartalo＋出す・始める・終わる・続ける・忘れる・合う (yhdysverbit) |
| V(ます-vartalo)＋上げる | new | planned: day 140 (day140-cleaning) | Vます-vartalo＋上げる (saada valmiiksi) |
| V(ます-vartalo)＋切れない | new | planned: day 91 (day91-moving-help) | Vます-vartalo＋切れない (ei pysty kokonaan) |
| V(ます-vartalo)＋直す | new | planned: day 79 (day79-review-junior) | Vます-vartalo＋直す (tehda uudelleen) |
| V(ます-vartalo)＋通す | new | planned: day 96 (day96-farewell) | Vます-vartalo＋通す (loppuun asti) |
| V（ます形）＋まして | new | planned: day 77 (day77-thanks-message) | ～まして (kohtelias て-muoto) |
| V(よう-muoto)＋としない | new | planned: day 129 (day129-mentor-meeting) | Vようとしない (ei edes yrita) |
| V(意向形)とする／としない | new | planned: day 127 (day127-welcome-party) | Vようとする (yrittaa, olla tekemaisillaan) |
| V(辞書形)／V(ない)＋こと | new | planned: day 37 (day37-gym) | V辞書形・ないこと (ohje, saanto) |
| V(辞書形)＋ことはない | new | planned: day 75 (day75-mama-advice) | Vことはない (ei tarvitse) |
| V(辞書形)＋つもりで／Vた＋つもりで | new | planned: day 74 (day74-rehearsal) | Vるつもりで (aikomuksella) |
| V(辞書形)＋といい／V(た)＋らいい（のに・なあ） | new | planned: day 44 (day44-tanaka-lunch) | Vといい・Vたらいい (toivottavasti, kannattaisi) |
| V(辞書形)＋には | new | planned: day 81 (day81-tax-office) | Vるには (jotta, siihen etta) |
| V(辞書形)＋一方だ | new | planned: day 105 (day105-month-end) | ～一方だ (yha enemman) |
| V(辞書形／た)／Nの＋ついでに | new | planned: day 111 (day111-day-trip) | ～ついでに (samalla kun) |
| V(辞書形/ない形)ように言う／注意する／伝える／頼む | new | planned: day 47 (day47-appraisal) | Vようにいう・注意する・伝える・頼む (epasuora kehotus) |
| V／Aたり V／Aたりする（vaihtelu） | new | planned: day 115 (day115-spot) | ～たり～たり (vaihtelu, epäsäännöllisyys) |
| Vつもりはない／Vつもりだった／Vたつもり | new | planned: day 82 (day82-ramen) | Vつもりはない・つもりだった・たつもり (kiistetty ja toteutumaton aikomus) |
| Vて-formほしい・Vないでほしい | new | planned: day 121 (day121-haruto-birthday-plan) | てほしい・ないでほしい (toive toiselle) |
| Vている／Nの＋最中に／最中だ | new | planned: day 128 (day128-health-check) | ～最中に (keskella, parhaillaan) |
| Vてくる／Vていく（muutos） | new | planned: day 98 (day98-grandma-morning) | ～てくる・～ていく (muutos ajassa) |
| Vなくちゃ／Vなきゃ［いけない］ | new | planned: day 50 (day50-crunch) | ～なくちゃ・～なきゃ (puhekielinen pakko) |
| V辞書形／Nの＋途中で／途中に | shaky | covered: day6-train, day7-100yen | 途中で・途中に (matkalla, kesken) |
| V辞書形／ないことにする・ことにしている | new | planned: day 37 (day37-goals) | ことにする・ことにしている (oma paatos) |
| V辞書形／ないことになる・ことになっている | new | covered: day1-morning | ことになる・ことになっている (ulkopuolinen paatos) |
| V辞書形＋しかない | new | planned: day 109 (day109-hanami-plan) | Vしかない (ei ole muuta vaihtoehtoa) |
| V辞書形＋ためには | new | planned: day 81 (day81-tax-office) | Vためには (jotta voisi) |
| V辞書形＋べきだ・べきではない | new | planned: day 99 (day99-mentor) | Vべきだ (pitaisi tehda, velvollisuus) |
| V辞書形ことがある・こともある | new | planned: day 78 (day78-receipts) | Vことがある・こともある (satunnainen poikkeus) |
| V辞書形ことは／が／を | new | planned: day 135 (day135-bicycle) | ～ことは・が・を (yleistys ja arvottaminen) |
| X（普通形）ことは X が／けど | new | planned: day 113 (day113-dress) | ～ことは～が (kylla mutta) |
| あ～・そ～（文脈指示） | new | planned: day 112 (day112-new-neighbour-move) | あ～・そ～ (tekstin sisainen viittaus) |
| あった／いた（huudahdus） | new | planned: day 80 (day80-lost-property) | あった (loytamisen huudahdus) |
| あんまり＋普通形＋から | new | planned: day 126 (day126-laundry) | あんまり～から (koska liikaa, puhekielinen) |
| いくら＋Vても／Adjくても | new | planned: day 76 (day76-parents) | いくら～ても (vaikka kuinka paljon) |
| いつ／どこ／何／だれ／どんなに＋ても | new | planned: day 87 (day87-collection) | 疑問詞＋ても (mika tahansa, poikkeukseton) |
| お＋（ます-vartalo）＋です | new | planned: day 76 (day76-dinner) | お～です (kevyt sonkeigo) |
| お～する | new | planned: day 36 (day36-shigoto-hajime) | お～する (nöyrä oma teko) |
| お～になる | new | planned: day 38 (day38-kickoff) | お～になる (kunnioittava toisen teko) |
| ご～いただく | learning | covered: day12-slack | ご～いただく (kohtelias pyyntö, kiitollisuus) |
| そのため（に） | new | planned: day 122 (day122-fiscal-close) | そのために (siksi, sita varten) |
| だけど／だけれど（も） | new | planned: day 126 (day126-mama-call) | だけど (mutta, lauseen alussa) |
| だって、普通形＋もの・もん | new | planned: day 137 (day137-gw-plan) | だって～もん (puhekielinen perustelu) |
| たとえ＋普通形（て形）＋も | new | planned: day 130 (day130-message-card) | たとえ～ても (vaikka kuinka) |
| つい＋V(て)しまう | new | planned: day 88 (day88-yamaguchi-return) | ついVてしまう (vahingossa, tahattomasti) |
| つまり、普通形＋（って）いうことだ | new | planned: day 119 (day119-wedding-prep) | つまり…（って）いうことだ (toisin sanoen) |
| とても＋V(可能)ない／Nではない | new | planned: day 48 (day48-phone-plan) | とても～ない (ei mitenkaan) |
| どんなに＋Vても／Adjくても | new | planned: day 73 (day73-outfit) | どんなに～ても (kuinka paljon tahansa) |
| なぜなら（ば）、普通形＋からだ | new | planned: day 138 (day138-new-senior-drink) | なぜなら～からだ (koska, perustelu) |
| まるで＋普通形／Nの＋ようだ（みたいだ） | new | planned: day 83 (day83-haruto-cooks) | まるで～ようだ (aivan kuin) |
| めったに＋kielto | new | planned: day 118 (day118-grandma) | めったに～ない (harvoin) |
| 期間＋ぶり（に） | new | planned: day 89 (day89-beiju-invite) | 期間＋ぶりに (pitkasta aikaa) |
| 決して＋普通形（ない形） | new | planned: day 120 (day120-wedding-words) | 決して～ない (ei missaan nimessa) |
| 普通形（N の／な-adj な）＋くせに | new | planned: day 103 (day103-last-day) | ～くせに (vaikka, moittiva) |
| 普通形（N の／な-adj な）＋ふりをする | new | planned: day 123 (day123-april-fool) | ～ふりをする (teeskennella) |
| 普通形（N の／な-adj な）＋ような気がする | new | planned: day 81 (day81-tanaka-quiet) | 普通形ような気がする (tuntuu silta etta) |
| 普通形（N の／な-adj な）＋ように見える | new | planned: day 48 (day48-grandma-video) | ～ように見える (nayttaa silta etta) |
| 普通形（N の／な-adj な）＋上（に） | new | planned: day 113 (day113-dress) | ～上に (lisaksi, paalle paatteeksi) |
| 普通形（N/な-adj だ voi pudota）＋といっても | new | planned: day 73 (day73-team-chocolate) | ～といっても (vaikka sanotaankin) |
| 普通形（た形）＋っけ？ | new | planned: day 104 (day104-mama-call) | 普通形っけ？ (muistelu, unohdus) |
| 普通形（ている）＋うちに | new | planned: day 90 (day90-haruto-walk) | 普通形うちに (ennen kuin liian myohaista) |
| 普通形（な-adj な／N の）＋わけがない／わけはない | new | planned: day 123 (day123-april-fool) | 普通形わけがない (ei mitenkaan voi olla) |
| 普通形（な-adj/N な）＋のでしょうか | new | planned: day 44 (day44-client-mail) | 普通形のでしょうか (kohtelias kysymys) |
| 普通形（な・の）＋おかげで／おかげだ | new | planned: day 54 (day54-milestone) | おかげで・おかげだ (myonteinen syy) |
| 普通形（な・の）＋せいで／せいだ | new | planned: day 40 (day40-delay) | せいで・せいだ (kielteinen syy) |
| 普通形（の）＋んだって？ | new | planned: day 78 (day78-rumour) | 普通形んだって？ (puhekielinen kuulopuhe) |
| 普通形／N＋にしても／にしろ／にせよ | new | planned: day 125 (day125-gift-shop) | ～にしても (vaikka olisikin) |
| 普通形／N＋ばかりで（～ない） | new | planned: day 139 (day139-flea-market) | ～ばかりで (vain, ei muuta) |
| 普通形／N＋ほど（＋myönteinen predikaatti） | new | planned: day 133 (day133-haruto-birthday) | ～ほど (aste, "niin paljon etta") |
| 普通形／Nの＋代わりに | new | planned: day 71 (day71-change-request) | ～代わりに (sen sijaan, vastineeksi) |
| 普通形＋くらいだ | new | planned: day 139 (day139-flea-market) | 普通形くらい (siina maarin etta) |
| 普通形＋とすれば／としたら／とすると | new | planned: day 100 (day100-hanami-plan) | ～とすれば・としたら・とすると (oletetaan etta) |
| 普通形＋とのことだ／とのことです | new | planned: day 101 (day101-wedding-invite) | 普通形とのことだ (kuulemma, viesti) |
| 普通形＋とは限らない | new | planned: day 48 (day48-phone-plan) | ～とは限らない (ei valttamatta) |
| 普通形＋とみえる／とみえて | new | drill in review | 普通形とみえる (nayttaa silta etta) |
| 普通形＋の（ん）ではないか | new | planned: day 129 (day129-mentor-meeting) | 普通形のではないか (paattelevä oletus) |
| 普通形＋の（ん）ではないだろうか | new | planned: day 105 (day105-month-end) | 普通形のではないだろうか (varovainen oletus) |
| 普通形＋のだ／なのだ／なのである | new | planned: day 120 (day120-wedding-words) | 普通形のだ (selittava toteamus, kirjallinen) |
| 普通形＋もの／もんだから | new | planned: day 75 (day75-leave-early) | もの・もんだから (perusteleva syy) |
| 普通形＋わけだ／わけである | new | planned: day 122 (day122-fiscal-close) | 普通形わけだ (johtopaatos, siis) |
| 普通形＋わけではない（必ずしも〜わけではない） | new | planned: day 43 (day43-famires) | 普通形わけではない (ei tarkoita etta aina) |
| 普通形＋可能性がある・可能性もある | new | planned: day 108 (day108-year-end-report) | 普通形可能性がある (on mahdollista etta) |
| 普通形かな | new | planned: day 42 (day42-short-replies) | 普通形かな (itselle esitetty pohdinta) |
| 普通形ため（に）／ためだ（原因・理由） | new | planned: day 118 (day118-rain) | ～ため［に］・ためだ (syy, ei tarkoitus) |
| 普通形だろう・普通形だろうと思う | new | planned: day 131 (day131-train-wedding) | 普通形だろう・だろうと思う (kirjallinen ennuste) |
| 普通形である | new | planned: day 92 (day92-probation-review) | ～である (kirjallinen kopula) |
| 普通形という～ | new | planned: day 82 (day82-transfer) | 普通形という～ (raportoitu sisalto) |
| 普通形ということだ | new | planned: day 112 (day112-new-neighbour-move) | 普通形ということだ (muodollinen kuulopuhe, vahvistus) |
| 普通形ということを／こと | new | planned: day 116 (day116-hanami-cleanup) | 普通形ということを (raportoitu vaite objektina) |
| 普通形の？（kysymys/selitys） | new | planned: day 106 (day106-tanaka-line) | 普通形の？ (puhekielinen selittava kysymys) |
| 普通形のだろうか | new | planned: day 130 (day130-message-card) | 普通形のだろうか (kirjallinen pohdiskeleva kysymys) |
| 普通形はずがない／はずはない／はずだった | new | planned: day 132 (day132-family-table) | 普通形はずがない・はずだった (mahdottomuus ja toteutumaton odotus) |
| 普通形らしい（伝聞・推量） | new | planned: day 78 (day78-rumour) | 普通形らしい (kuulopuhe, paattely) |
| 普通形んじゃない？ | new | planned: day 110 (day110-haruto-plan) | 普通形んじゃない？ (pehmea arvaus) |
| 別に＋kielto | new | planned: day 104 (day104-cafe-date) | 別に～ない (ei erityisesti) |
