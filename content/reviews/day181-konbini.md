# Review: day181-konbini

prompt: content/REVIEWING.md · input: review/day181-konbini.md

No Gemini in Build 26: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; the town konbini 夜 八時, Sat 29 May (ruling 7; F). 20 nodes, 20 teach words; no variants (narration has no first person; the player speaks polite to the clerk).
- Matches news 181 (梅雨入り today; rain all weekend; slippery floors and stairs → the 「足元にご注意ください」 sign and the slip).
- Choices: what she goes out for: milk for tomorrow's breakfast and 部屋干し用の洗剤 for tomorrow's big indoor wash with the new 除湿機 (washing piled up since Thursday; day182-room-dry uses it). It sold well all day; the last one on the bottom shelf. ¥258 milk + ¥398 detergent = 六百五十六円. Back home the 除湿機 she left on has water in its tank (neutral on the model, as day180-delivery's is not known here).
- Slip: c_umbrella option 3 (walking in with the dripping umbrella) → the clerk asks her to use a 傘袋 → c_umbrella_again (bag it | the stand outside).
- Typed (ask): 部屋干し用の洗剤はありますか and family as grids (は／って／no particle; あります／置いてあります／売っています／どこ…; 探しているんですが; 見つからない／見当たらない／ないんですが; 買いたい／ほしい). Branch: plain 洗剤は… (natural too) → clerk_which (the clerk asks if she means the indoor-drying kind) → clerk_where.
- Probe (real JMdict, scratch script, not committed): 45 inputs, 45 as intended — 31 accepted (incl. kana へやぼしようのせんざいはありますか, 部屋干し用洗剤は…, 有りますか, 欲しい, 探してる contraction, すみません／あの openers), 5 to the branch, 9 rejected (牛乳はありますか, はい, いくらですか, 部屋干し用の洗剤です, 傘袋はありますか, ありました…). 置いてありませんか was added after the first probe.
- Targets: g-tara-ta on open (冷蔵庫を開けたら、…もうなかった), outside (外に出たら、雨が、さっきより強くなっていた), last_one (しゃがんで見てみたら、…最後の一つが残っていた), close (部屋に戻ったら、…水がたまっていた); g-mieru-kikoeru on open (雨の音が聞こえる), outside (コンビニの明かりが見える), way_home (テレビの笑い声が聞こえた). All every path, no variants. New vs day20／day144 and day6／day14.
- Pins: 部屋干し, 傘袋, 洗濯日和 (glosses), 札 ふだ 1298970/3, 段 1633690/2, 除湿機 1711250.
- validate warnings kept: 部屋干し／傘袋／洗濯日和 (glosses), お気 (接客敬語 split, as in earlier konbini quests).
- Sources: all authored.

## Claude review (2026-12-27)

Read in full. open: 「牛乳が、もう入っていなかった」 → 「牛乳が、もうなかった」. たら…た and 聞こえる／見える all natural. Set `review: ai-checked`.
