# Review: day62-tourist

prompt: content/REVIEWING.md · input: review/day62-tourist.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- All lines are authored. The tourist is a Swedish university student of Japanese (careful, simple です／ます); Sweden gives the player a non-English language to ask about (「ありがとう」はスウェーデン語で何ですか → タック; こんにちは → モイ).
- Targets: g-wa-go-de-nan (she asks 「これは、日本語で何ですか」 at the ticket gate; the player types the reverse question in word_q), g-okuni-wa-dochira (typed in ask_country; a plainer どこから来ましたか／国はどこですか is correct Japanese and branches to country_plain, where she names the polite phrase from her textbook), g-joshi-mo (この町にも, 雪野温泉へも, 北川駅でも, 家にもホテルにも, 観光案内所にも). Review: と in directions (曲がると、左に入口) and V辞書形まで (信号が見えるまで、まっすぐ) in route_check; Nまで typed in minutes_q (公園まで歩いて十五分ぐらいです).
- Route to 中央公園 is new canon (北口, straight to the second traffic light, right, entrance on the left, about 十五分 on foot). 十五分 avoids the 十分 じゅっぷん／じゅうぶん ambiguity.
- News facts used: the 梅 at 中央公園 (day 60) and the station's 観光案内所 seeing foreign visitors almost every day (day 62, from the controller). Not used: the 梅まつり (day 63).
- Etiquette: switching to katakana English when a learner asks in Japanese (hedged: some visitors are glad of English).
- Pins/readings: 曲がる s2 "to turn", 改札 s2 "ticket gate", 信号 s2 "traffic light", 楽しみ s2 "looking forward to"; 何 なん (何ですか／何と言おう), 日本 にほん, 外国人 and 観光案内所 merged, 一時／一時半／一時十五分／十五分 merged.
- 25 nodes, 30 words. Probes 161/161 in /tmp/sidequest-day62 (40+ per typed node, wrong answers included).

## Claude review (2026-12-24)

- The tourist is from Sweden (ストックホルム; タック, ヘイ), not Finland: the player is Finnish and the game keeps Finnish out. Sauna line now "スウェーデンでは、家にもホテルにも、サウナがよくありますから" (−5°C). Grammar note examples and the canon line follow.
Set `review: ai-checked`.
