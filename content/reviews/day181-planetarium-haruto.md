# Review: day181-planetarium-haruto

prompt: content/REVIEWING.md · input: review/day181-planetarium-haruto.md

No Gemini in Build 26: the controller does the language review and records it with its decisions below.

## Author notes

- f-m only, station `away: planetarium` 昼 (ruling 7; C T). 28 nodes, 23 teach words (two on the slip path: 小声, 響く). The other profiles have day181-planetarium (美和さん); same programme, different scene and lines.
- No target of its own (ruling 9). Repeats on base lines with no variants: g-mieru-kikoeru on h_rain (雨でも満天の星が見えるらしいぞ), dark (外の雨の音は、ここまでは聞こえない), k_triangle (明るい星が三つ見えますね); g-tara-ta on exit (ドアを出たら、雨は朝より強くなっていた — worded differently from the plan's konbini example so F's day181-konbini isn't echoed).
- Etiquette: c_whisper option 2 (saying 「知ってる！」 out loud) → h_shh → c_whisper_again (the other two). Hedged: in a planetarium people watch quietly or whisper.
- Romance beat (light): h_once / c_once (both +1) / h_reply. Nothing booked beyond 12 June.
- Typed: type_ticket (二枚 for the 一時半 show). Two adults / two / two people / チケットを二枚 / with 一時半の回を etc. → paid; one ticket / one person → b_one (ハルト: 俺の分は？ and he corrects it to two). Probe with the real dictionary (scratch, not committed): 45 inputs, all as intended after adding 大人二人で, 二枚をお願いします, 大人の二枚, 大人二枚、一時半の回で — incl. digits (大人2枚, 2枚ください, 1枚), kana (おとなにまいおねがいします, にまいください, ふたりです), fillers, お願いしまーす. Rejected as intended: お願いします, はい, 大人, 子ども二枚, 大人三枚, 三枚ください, 大人一枚と子ども一枚, 千円です, 次の回, 大人二枚を; 大人二枚で大丈夫です is also rejected (odd at a ticket window; not added).
- New canon chosen (shared with day181-planetarium): programme 「夏の星座と七夕」, 約四十五分, 十時半／一時半／三時／四時半, 大人 五百円, 子ども（中学生まで）二百円, unreserved seats, a live 解説の人. f-m: ハルト's idea; she paid both tickets; something warm by the station on the way back; her navy umbrella's sky (day 171/172) — 「こっちにも空があった」.
- Pins: 夏の大三角 and 織姫 (authored glosses). Readings: times, prices, 7月7日／七月七日 しちがつなのか, 1回 いっかい, 七夕祭り, 星祭 ほしまつり, 天の川 あまのがわ, こと座／わし座／はくちょう座, 関東甲信, 一日中, 傘立て, 二人 ふたり, 一人 ひとり.
- validate warnings kept: see the YAML header.
- Sources: k_tanabata adapted from tatoeba:1018194 (controller review); the rest authored.

## Claude review (2026-12-27)

Read in full. k_tanabata was Tatoeba's encyclopedic sentence with digits (年に1回, 7月7日), odd from a planetarium presenter → 「七夕は、星祭りとも呼ばれます。天の川に隔てられた恋人同士の二つの星が、年に一回だけ会えるとされる、七月七日のお祭りです。」 (source adapted; unused pins removed; test updated); k_rain 「七夕のころは」 → 「七月の初めは」 to avoid repeating 七夕. The romance beat stays f-m only. Set `review: ai-checked`.
