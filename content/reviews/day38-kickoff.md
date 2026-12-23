# Review: day38-kickoff

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all quest lines authored. Grammar-note examples: g-o-ni-naru tatoeba:201362, 10276524, 9546334; g-ukemi-sonkei tatoeba:80841 plus two authored (社長はもう帰られました, 先生が書かれた本); g-tokubetsu-sonkeigo tatoeba:1715920, 187730, 2676022, 216977.
- Scene (ruling 1): Wed 6 Jan, the kickoff at 十時 (the 朝会 ended early at 九時半). She meets 小林さん (first time in person) and 森課長 at the 受付, 名刺交換 in the 会議室 with 部長 and 田中先輩 (etiquette slip: one hand, card into the pocket), 部長's おかけになってください／どちらになさいますか, the tea (typed 召し上がってください), 森課長's project (web booking for 来店 at the showroom, now phone only), the schedule (slip: 拝見してください for the clients' looking), 小林さん's smartphone question (ご覧になれますか, 予約される), 部長's 森課長が言われたように, the 要望 mail tomorrow (day39-requirements), 森課長's thanks for day 29's call (受けてくださった), the goodbye at the lift (typed), and 部長 making her and 田中先輩 the project's 担当.
- Choices: 森課長's full name 森 誠 and 営業部 (the card needs a full name; new canon). 納品 二月二十六日（金） is the last weekday before the end of February 2027. 小林さん calls his boss 森 (uchi/soto). The slot is office 昼 as the plan says; the text keeps ruling 1's 十時 (concern: the HUD shows 昼 for a ten o'clock meeting).
- Pins: 受付 1588060 s1, 画面 1197610 s1, まとめる 1440930 s1, ご覧 1270760 s3 (not "(please) try to"). Readings: 二人／お二人 ふたり (kuromoji gave ににん), 一階 いっかい, the merged clock times and the date, お～ forms with their base verbs.
- Probe (real JMdict, /tmp/sidequest-day38-kickoff, f-m and m-m): 114/114 as intended after one round (added お世話になっています, 今後ともどうぞ…, 今日はありがとうございました). Rejected on purpose: はい, こんにちは, いらっしゃいませ, お待たせしました, 待っていました (greet); 食べてください, いただきます, 拝見してください, 召し上がります (serve); お疲れ様でした, さようなら, じゃあね, お先に失礼します (bye). Branch: お茶をどうぞ／どうぞ／飲んでください → tea_plain, where 部長 models 召し上がってください.
- validate warnings kept: 九時半, 九時五十五分, 二月二十六日 (merged times/date), お気 (in bye's answers).
- Length: 30 nodes (incl. end); 21 teach words on the main path.

## Claude review (2026-12-23)

- `mori_hello`: 「森と申します」 (a client introducing himself; でございます sounded stiff), teaching 申す instead of g-gozaimasu; test follows.
- Slot time 朝 (the meeting runs 十時–十一時); test follows.
- Kept: respectful forms in her narration (出された, 飲まれた) teach 受身形 as 尊敬語 and are normal in business-style narration.
Set `review: ai-checked`.
