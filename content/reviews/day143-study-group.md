# Review: day143-study-group

prompt: content/REVIEWING.md · input: review/day143-study-group.md

No Gemini in Build 21: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, office 夕方 (ruling 4; C T). 鈴木さん's first study-group meeting for the June cloud exam: 高橋さん helps, the player came with yesterday's konbini snacks (day142-konbini, written in parallel: only "お菓子" is named), 藤井さん asks to listen in. 23 nodes, 19 teach words.
- Target g-ba, every path: s_worry (どうすれば覚えられるか), t_advice (毎朝の電車で三十分やれば), t_ok (人に説明できれば). Review: g-kikan-ni-kaisuu (s_plan 週に二回, t_advice 一日に十問, close), g-te-naide (s_explain 自分でサーバーを買わないで…借りて使う).
- Etiquette: answer_f option 3 (えっ、そんなことも知らないんですか？) → f_slip (高橋さん) → answer_again (two). Both good options hand the explanation to 鈴木さん (canon day 129: teaching is the best way to learn).
- Typed: quiz (バックアップ with です／だと思います／を取ること／を取っておくこと／と言います／じゃないですか／でしょうか／ですよね, prefixes はい／えっと／答えは); branch 1 冗長化／レプリケーション → quiz_alt. Probe with the real JMdict: 43 answers (incl. コピー, データ, ログイン, bare はい, バック rejected), 0 mismatches after adding four forms the first probe missed.
- Pins: 解く 1198890/3 (solve), 合う 1284430/2 (be correct; the card's first glosses are "to fit, to match"), バックアップ 1098770/3. Readings: 問題集 merged (もんだいしゅう), 十分 じゅうぶん (written 十分に間に合います so it is not read 十分間), 冗長化, 心強い.
- validate warnings kept: せる (kuromoji splits 聞かせていただけ in f_join and させ in a hint), 思い出せる (hint only).
- Choices made: the group meets Mondays and Wednesdays at 六時 until the exam (the plan said 週に二回); 高橋さん's Kansai kept light (ほな, ええ, そやね, 来はった, 知らん, ほんまに, よう知ってはりますね).
- Sources: all authored; Tatoeba had 週に二回 sentences (159391, 162600) but none for the scene.

## Claude review (2026-12-25)

- `s_role`: 鈴木さん said 心強いです on day 142 → 「助かります」 (teach 助かる).
- `advice`: 去年の自分 implied she sat an exam last year → 新人のころの自分.
- `quiz`/`t_right`: 毎日三時 could read as 3 p.m. → 毎晩三時.
Set `review: ai-checked`.
