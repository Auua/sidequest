# Review: day188-bookshop

prompt: content/REVIEWING.md · input: review/day188-bookshop.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: station-shops` 夕方, Sat 5 June (ruling 8; F). 24 nodes, 22 teach words; one variant node (guide_think: f-m with ハルト, others thinking of going again), which teaches nothing. The player is polite to the staff throughout (no first person), so no male variants.
- Choices for ruling 8: the shop is 「ひだまり書店」 (news 187 names none), opposite the パン屋 and next to the post office (canon 146: the post office is opposite the 八百屋, next to the パン屋). The present: 『やさしい英語で読む　サッカーの名選手』, a football book in easy English (it links his best-yet English and his サッカー部; the picture dictionary is offered and called 小学生向け). The 月見町 guide is bought on every path. News facts used: two floors, the children's / picture-book corner upstairs, the しおり for the first hundred customers (gone by the evening).
- Slip: c_pick option 3 (photographing a page to send to 母) → slip (店内での撮影は、ご遠慮いただいております) → c_pick_again (two fine ways). Hedged note: many bookshops ask this.
- Targets (repeats of day-185's g-ichi and g-dore): g-ichi on open (パン屋の前、郵便局の隣), staff_where / staff_sports (二階の、一番奥の棚の上; 雑誌の後ろの棚), staff2_book (日本語の訳は、ページの裏), stairs (階段の横の棚); g-dore on shelf (三冊のうち、どれがいいだろう) and staff2_rec (この三冊のうち、どれでも読めると思います). All on every path, none in a variant.
- Typed: where_q is a grid of 15 things asked for (英語の本, 中学生向けの英語の本, 洋書, 洋書コーナー, 英語の参考書, 英語の辞書 …) × 20 ways of asking (はどこにありますか, はどちらですか, は何階ですか, ってどこですか, を探しているんですが, はありますか …); branch 1 (サッカーの本 / スポーツの本 / スポーツのコーナー … × the same 20) → staff_sports, which also sends her upstairs. age_q: 中学一年生／中一／中学生／十二歳／十三歳 with です, 〜の男の子です, いとこの子で、〜, 中学生になったばかりです, and combinations (十二歳で、中学一年生です). Both ages accepted (his birthday is not canon).
- Probe (real JMdict, scratch script): where_q 42/42 as expected (29 accepted incl. kana, 何階／なんかい, 英語の本、どこですか, 洋書コーナー; 6 → branch; 7 rejected: トイレ, 英語の本をください, はい, マンガ, いくら, レジ, a bare 本はどこですか); age_q 41/41 (33 accepted incl. digits 中1／12歳 and two-sentence answers; 小学生, 小学六年生, 二十歳, 十四歳, 高校生, 中学二年生, はい, 男の子です rejected).
- Pins: 棚 1416700, 訳 2057030 (やく, translation; reading pinned), 遠慮 1178450/2 (refraining), 横 1180570/4 (beside), 差し上げる 1291270/2 (to give). Readings: 札 ふだ, 一番上 いちばんうえ, 一人 ひとり, 陽太くん, 月見町, 月見寺, 紫陽花, 洋書, 焼きたて.
- validate warnings kept: 陽太くん, 月見寺 (names merged for their readings), ハルト, せる (お待たせ), おかけ (カバーはおかけしますか), 二千六百四十円 (merged for its reading; not taught).
- Sources: all authored (Tatoeba searched: 196916 プレゼント用に包んでください fits only an option, which carries no source; the option keeps it in a longer sentence).

## Claude review (2026-12-27)

Read in full; the shop agrees with news 187 (two floors, children's corner upstairs, the しおり gone); the 商店街 layout agrees with canon 146; g-dore (三冊のうち、どれが) and g-ichi (二階の、一番奥の棚の上) natural; the 月見寺 line varies by profile correctly (f-m with ハルト; others went alone in March, canon 111). No changes. Set `review: ai-checked`.
