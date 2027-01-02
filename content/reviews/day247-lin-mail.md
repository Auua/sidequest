# Review: day247-lin-mail

prompt: content/REVIEWING.md · input: review/day247-lin-mail.md

No Gemini in Build 36: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 夕方, Tue 3 Aug (ruling 3; controller rulings; D). 15 nodes, no variants (the player's mail polite and warm; plain to 藤井さん; no first person in the options; narration 私).
- **Story:** a little after 五時, 林さん's first mail from 台中 (in two document nodes): thanks for last Friday (canon 243); she flew home on Sunday (new); 台中 is hot too; she uses the 扇子 every day; her family saw the 寄せ書き; her university in Japan starts again at the end of September (controller rulings). She is writing a report on the internship for her university; her teacher said one sentence should be rewritten: 「二週間のインターンで、報連相の大切さが、とても勉強になりました。」 (大切さ does not fit 勉強になる). The player sees why (both c_fix options are the same point) and sends two ways: 「…報連相の大切さを学びました」 / 「二週間のインターンは、とても勉強になりました」, plus the news that 高橋さん rewrote the 手順書 today thanks to her notes (day247-manual-fix) and an offer to look at anything else. 藤井さん adds 「林さん、加油！」 (canon 233). Taichung is one hour behind Japan (UTC+8 vs +9).
- **Her slips (never corrected, Review Focus 3):** 「皆さんは、とても優しいの人たちですね」 (the な／の slip, as day 242's やさしいのシステム) and 「また日本の大学が始めます」 (始める for 始まる). No node corrects or mentions them; the test checks 優しい人／大学が始まります appear nowhere else. The report sentence is different: she explicitly asks for that one to be fixed (ruling 3).
- **Slip:** c_more option 3 (also correct all the mistakes in her mail) → 藤井さん: she wrote it so carefully; just what she asked → c_more_again (the one sentence | with a short reason). Recalls canon 240 (she wants her own words). Etiquette note hedged.
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-te-hoshii: n_want (林さんは、この一文を、私に直してほしいのだ), reply (ほかにも見てほしいところがあったら、いつでも送ってくださいね). New vs day121 and the 昼 quest: a former intern's request by mail; the mentor's offer.
  - g-naosu: mail_2 (この文だけ、書き直したほうがいいと言われました), reply (高橋さんが、手順書をわかりやすく書き直してくれました). New vs day79 / day160.
- Pins: 扇子 1390730, 一文 1166330/1, 学ぶ 1206530, 頼む 1548370/1, 一言 1575990/1, おかげ 1001640/2; 直す 1599390/1 ("to fix"); authored glosses 林美玲, 報連相, 大切さ. Readings: 林さん, 林美玲 りんめいれい, 様 さま, 日本 にほん, 一文 いちぶん, 一言 ひとこと, 加油 じゃーよう, 大切さ.
- validate warnings kept (in the YAML header): お忙しい, 報連相／大切さ (glosses), 学べる／書ける, ざんねんだ.
- No typed node (the row is D only), so no probe. Sources: authored.

## Claude review (2027-01-01)

Read in full. No changes. Only the sentence 林さん asked about is corrected; her slips in the mail stay. 台中 is one hour behind Japan. Set `review: ai-checked`.
