# Review: day25-leave-on-time

No Gemini in Build 4: the controller adds the language review and its decisions below.

## Author notes (Claude, Opus, agent D, 2026-12-23)
- Sources: all lines `authored`. g-te-sumimasen note examples: Tatoeba 126710 (遅れてすみません), 137945 (待たせてごめん), 124723 (電話するのを忘れてごめんなさい).
- Story: Thu 24 Dec, 五時五十分 → 六時 (定時, ruling 1, quoted in clock). 部長's word from day24-standup (定時で帰りましょう) is recalled in six and by 田中先輩. All profiles: the reason is a short 約束／用事 on f-m (the dinner is not explained to coworkers) and a friends' Christmas party on f-f, m-f, m-m (option and outside variants, `when: { player: female, partner: male }` for f-m). 田中先輩 stays for a bug (gender-neutral speech, no 私／僕).
- Grammar: g-te-sumimasen (new note, vault "Vてすみません (anteeksi etta)", checked by validate): 鈴木さん's 遅くなってすみません (suzuki_late), the typed target apology (先に帰ってすみません／手伝えなくてすみません, alone or with お先に失礼します), tanaka_plain (「先に帰ってすみません」なんて思ってる？). Review: お先に失礼します, お疲れ様 (day2-leaving); 〜って言ってた.
- Branches (R15): a plain goodbye (お先に失礼します, with お疲れ様です, お先です, 先に帰ります, お疲れ様です alone; すみません、 is stripped as a filler) is correct, polite Japanese → tanaka_plain, which names the Vてすみません apology and says not to worry, then rejoins.
- Slip: tanaka_ask option 3 (telling the whole evening in detail; f-m: the date with her boyfriend; others: the party) → etiquette note (hedged) → tanaka_again with only the two short reasons; tanaka +1 only on a first short reason. The slip option's `en` does not name the slip.
- Readings/pins (export checked): 五時五十分 ごじごじゅっぷん (merged), あと十分 じゅっぷん (pinned; no じゅうぶん in the quest), 一人 ひとり, 今日中 きょうじゅう, 気にし merged to 気にする (card "to mind, to care about, to worry"), 片付く s3 "to be finished" (as day2-leaving), 立ち上がっ base 立ち上がる.
- Probes (real JMdict, f-m and m-m, /tmp/sidequest-day25-leave-on-time, not committed): 44/44 as intended per profile after one fix (お疲れ様です and 先に帰ります alone moved from rejected to the plain branch: both are natural goodbyes).
- Length: 15 nodes, 20 teach words.

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid and hint; checked flags (gift_item, gift_wrapped) and canon.

**Decisions:** none needed. Vてすみません is drilled with a plain お先に失礼します branch that 田中先輩 answers kindly; the f-m variant (約束, the over-sharing slip about ディナー) keeps the date private as the brief asked. 鈴木さん's 遅くなってすみません models the pattern.
