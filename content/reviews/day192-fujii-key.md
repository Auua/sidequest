# Review: day192-fujii-key

prompt: content/REVIEWING.md · input: review/day192-fujii-key.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夜 (ruling 4; C). 25 nodes, 20 teach words; no variants (the player's plain lines to 藤井さん have no first person or gendered endings).
- Choices for ruling 4: the player saw a new みどり管理 notice on the entrance 掲示板 at 七時 (梅雨: slippery corridors and stairs; lost key etc.: phone at any hour, number at the bottom). At 八時半 藤井さん rings at 305 (she stayed late adding the full-width-digits test, day192-tests-pass); at 206 the bag holds wallet, phone, 手帳, folding umbrella, the bike key (with a bell; kept separate) but no room key; her 合鍵 is with her mother in 仙台. Typed: where is the number (the entrance 掲示板). Taking off the wet raincoat, it clinks: the key is in its inside pocket (put there in the morning rain). 山口さん (205) looks out; she keeps a bell on her key. 藤井さん: from tomorrow the key lives in her bag's inside pocket; she'll buy a bell at the weekend. みどり管理 never phoned.
- Slip: c_react option 3 (あはは、藤井さんらしいね) → 藤井さん: 笑いごとじゃ… → c_react_again (two apologies).
- Targets: g-arimashita-hakken on fujii_bike (自転車の鍵は、ありました), fujii_found (あ……ありました！), fujii_report (でも、ありました); g-basho-desu on fujii_spare (合鍵は、仙台の実家です), fujii_board (管理会社の番号は、入り口の掲示板ですね), fujii_report (鍵は、レインコートの内ポケットでした), fujii_decide (鍵の場所は、かばんの内ポケットです); g-gimonshi-ka repeated on fujii_lost (どこに置いたか、全然覚えていなくて) and yamaguchi_bell (どこにあるか、音ですぐわかる). New vs day27 (合鍵 found while cleaning) and day49 (the drill).
- Pins: 内ポケット, 管理会社 (glosses, merged), 中身 1599430/1. Readings: 預け あずけ (base 預ける; kuromoji gave あづけ), 二〇六 にまるろく, 二〇五 にまるご, 入り口, 合鍵, 七時, 八時半, 二十四時間.
- validate warnings kept: お気 (お気をつけください), 管理会社 (glossed), 八時半, 二〇六, 二〇五 (merged, not taught), せる (a note's はっきりさせる).
- Sources: all authored (tatoeba:161208 私は鍵をどこに置いたか覚えていない。 was the model for fujii_lost, rewritten in her polite speech).
- Probe (real JMdict, f-m): number_q 47 inputs: 入り口の掲示板／入口／けいじばん／一階の／下の／一階の入り口の掲示板, with です／に書いてあります(ありました／ある／あった)／に貼ってあります(ありました／あった)／にあります(あった)／に出てました／を見ればわかります／を見て, 番号は／管理会社の番号は／みどり管理の番号は, さっき…で見ました, 七時に入り口にお知らせが貼ってありました, 入り口のお知らせ, 一階の入り口です, fillers and final よ／ね: all accepted; スマホ, 部屋, わかりません, 知りません, 管理会社です, みどり管理です, ドア, かばんの中, はい, いいえ, 郵便受け rejected. 0 unexpected after adding に貼ってあった.

## Claude review (2026-12-27)

Read in full; 藤井さん in 206, 山口さん in 205 agree with canon; ありました！ (g-arimashita-hakken) and 鍵は、レインコートの内ポケットでした (g-basho-desu) natural. No changes. Set `review: ai-checked`.
