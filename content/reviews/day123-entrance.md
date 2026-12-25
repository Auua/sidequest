# Review: day123-entrance

prompt: content/REVIEWING.md · input: review/day123-entrance.md

No Gemini in Build 18: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, office 朝 (rulings 2, 3, 7; C T). 高橋さん at the third-floor lift at nine (first meeting in person; light Kansai: ほんまに, 書いてくれはった, 会うてます), the 入社式 at ten, 藤井さん's self-introduction (仙台, Python, first time alone, sweets and walks), the mentors' introductions, the welcome sweet, and 藤井さん moving into 206 of the player's building. 30 nodes (the maximum), 22 teach words.
- Review grammar: g-to-iimasu (senpai_words: 先輩はいつも『…』と言っていました — the player quotes her old senior's words; the self-introduction options also say {player}と言います／と申します), g-you-desu (office: 緊張しているようだ; fujii_nervous: かなり緊張しているようだ).
- Etiquette: self_intro option 3 (a chummy 敬語とか、いらないからね at the ceremony) → intro_again (部長 coughs).
- Reads `welcome_sweet` (cookies | sakura_choco; unset → gift_plain "小さなお菓子").
- Typed: greet_q (おはようございます／よろしくお願いします／お待ちしていました／ようこそ…; はじめまして → branch taka_hajime: they met on screen), floor_q (三階です／上の階です／三〇五号室です, digits too).
- Probe (real JMdict): 50 answers, 0 mismatches after fixes. Added from the probe: こちらこそ、／これから／はい、 prefixes; 三〇五号室 forms (readings 三〇五: さんまるご so the kana works); 一つ上です. Rejected as intended: はい, こんにちは, 二階です, 四階です.
- My choices: the 入社式 is only 藤井さん (高橋さん is a transfer, welcomed at the ceremony by 部長); the senior she quotes is unnamed 先輩 (田中先輩 in canon terms; kept general so it fits every past).

## Claude review (2026-12-25)

- `surprise`: 206 was not 「ずっと」 empty (石井くん left on 21 Mar) → 「石井くんが引っ越してから空いていた」.
Set `review: ai-checked`.
