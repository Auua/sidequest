// The week 34 news items (content/news/day232.yaml … day238.yaml) and day files, compiled with the real dictionary.
// The 海の日 beach clean at かもめ浜 (about 三百人, about 八百キロ, over half plastic), the term ends today and the summer
// holidays start tomorrow (自由研究; no children alone at the river), 土用の丑の日 on Wed 21 July (queues, prices high, an
// Edo custom), the first 猛暑日 (三十五度; 図書館 and 公民館 open to rest in; 大暑 tomorrow), tomorrow's 花火大会 road
// closures 五時〜十時 (extra trains, no taping off spots, the top of the 土手 free), tonight's 花火大会 (七時半, about
// 八千発, a light wind, about 十万人 expected), and the morning after (about 十万人 came, safely; volunteers' clean-up).
// うなぎ stays off the banned list: news 234 is about it, in general terms only (no shop, no price).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [232, 233, 234, 235, 236, 237, 238]
const DATES: Record<number, [string, string, string]> = {
  232: ['2027-07-19', '月曜日', '二百三十二日目'],
  233: ['2027-07-20', '火曜日', '二百三十三日目'],
  234: ['2027-07-21', '水曜日', '二百三十四日目'],
  235: ['2027-07-22', '木曜日', '二百三十五日目'],
  236: ['2027-07-23', '金曜日', '二百三十六日目'],
  237: ['2027-07-24', '土曜日', '二百三十七日目'],
  238: ['2027-07-25', '日曜日', '二百三十八日目'],
}
let build: ContentBuild

beforeAll(async () => {
  if (hasData) build = await fullBuild()
}, 120000)

const item = (day: number) => {
  const n = build.news.find((x) => x.src.day === day)
  if (!n) throw new Error(`no news for day ${day}`)
  return n
}

const words = (day: number) => {
  const { news } = item(day).result
  return [news.headline, ...news.sentences].flatMap((rt) => rt.tokens)
}
const word = (day: number, surface: string) => words(day).find((t) => t.surface === surface)
const reading = (day: number) => words(day).map((t) => t.reading).join('')

describe.skipIf(!hasData)('week 34 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored, has a review state and names no real city', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋|京都/u)
    expect(src.source).toBe('authored')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('names no shop, no person, no client, no railway company and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(
      /山口|藤井|葵|佐藤|中島|美和|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|本配属|梅酒|かき氷|和菓子屋|名刺|古紙|提案|明細|ミニトマト|バジル|フィルター|本屋|ずんだ|かまぼこ|駅員|朝会|打ち合わせ|通路側|号車|基本情報|試験|仏壇|迎え火|冷やし|ラーメン|期末|休暇|あさがお|帯|東口|JR|林|暑中|見舞い|はがき|郵便局|切手|インターン|台湾|中国語|浴衣|着付け|下駄|草履|屋台|読書感想文|エアコン|スーパー|桜|橋|シート|一万発/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 232: the 海の日 beach clean at かもめ浜: about 三百人 from 七時 for two hours, about 八百キロ, over half plastic', () => {
    const { headline, text } = item(232).src
    expect(headline).toBe('海の日、海岸で清掃活動')
    expect(text).toContain('海の日のきょう、「かもめ浜海水浴場」で、ボランティアによる清掃活動が行われました')
    expect(text).toContain('およそ三百人が参加し、朝七時から二時間ほどかけて')
    expect(text).toContain('集まったごみは約八百キロで、その半分以上が、ペットボトルやビニール袋などのプラスチックでした')
    expect(word(232, '三百人')).toMatchObject({ reading: 'さんびゃくにん' })
    expect(word(232, '八百')).toMatchObject({ reading: 'はっぴゃく' })
  })
  it('day 233: the first term ends today (Tue 20 July); summer holidays from tomorrow to 三十一日 Aug; 自由研究; the river', () => {
    const { headline, text } = item(233).src
    expect(headline).toBe('小中学校、あすから夏休み')
    expect(text).toContain('きょう、一学期の終業式が行われ、子どもたちは、あすから夏休みに入ります')
    expect(text).toContain('夏休みは八月三十一日までで')
    expect(text).toContain('「自由研究」')
    expect(text).toContain('子どもだけで川に行かないよう呼びかけています')
    expect(reading(233)).toContain('しゅうぎょうしき')
  })
  it('day 234: today (Wed 21 July) is 土用の丑の日: queues at うなぎ屋, prices still high, an Edo custom', () => {
    const { headline, text } = item(234).src
    expect(headline).toBe('きょうは土用の丑の日')
    expect(text).toContain('市内のうなぎ屋では、昼前から店の外に長い列ができ')
    expect(text).toContain('今年も値段は高いままです')
    expect(text).toContain('江戸時代からの習慣')
    expect(text).not.toMatch(/円/u)
    expect(reading(234)).toContain('どようのうしのひ')
  })
  it('day 235: the first 猛暑日 (三十五度) today, Thu 22 July; five to hospital; 図書館 and 公民館 open; 大暑 tomorrow', () => {
    const { headline, text } = item(235).src
    expect(headline).toBe('今年初めての猛暑日')
    expect(text).toContain('市内の最高気温は三十五度まで上がり、今年初めての猛暑日になりました')
    expect(text).toContain('図書館や公民館などを、暑い日にだれでも入って休める場所として開いていて')
    expect(text).toContain('あすは大暑で')
    expect(reading(235)).toContain('もうしょび')
  })
  it('day 236: tomorrow\'s 花火大会: roads closed 五時〜十時, extra trains from 八時半, no taping, the top of the 土手 free', () => {
    const { headline, text } = item(236).src
    expect(headline).toBe('あすの花火大会、交通規制も')
    expect(text).toContain('夕方五時から夜十時まで、河川敷の近くの道を車で通ることはできません')
    expect(text).toContain('花火が終わる八時半ごろから、帰りの客のために臨時の電車を出す予定です')
    expect(text).toContain('テープを張って、前の日から場所を取ることは禁止されています')
    expect(text).toContain('土手の下の有料席のほか、土手の上では無料で花火を見ることができ')
    expect(word(236, '河川敷')).toMatchObject({ reading: 'かせんじき' })
  })
  it('day 237: tonight (Sat 24 July) 七時半 to 八時半, about 八千発 (not 一万発); clear, a light wind; about 十万人 expected', () => {
    const { headline, text } = item(237).src
    expect(headline).toBe('今夜、河川敷で花火大会')
    expect(text).toContain('今夜七時半から、河川敷で花火大会が行われ、八時半までの一時間に、約八千発の花火が打ち上げられます')
    expect(text).toContain('夕方からは弱い風が吹く見込みです')
    expect(text).toContain('十万人ほどが来ると見られ')
    expect(word(237, '八千発')).toMatchObject({ reading: 'はっせんぱつ' })
    expect(word(237, '河川敷')).toMatchObject({ reading: 'かせんじき' })
    expect(word(237, '一日')).toMatchObject({ reading: 'いちにち' })
  })
  it('day 238: about 十万人 came last night; it ended safely; about 二百人 volunteers cleaned up from 六時 this morning', () => {
    const { headline, text } = item(238).src
    expect(headline).toBe('花火大会に十万人')
    expect(text).toContain('実行委員会のまとめで、約十万人が訪れました')
    expect(text).toContain('大きな事故はなく、大会は無事に終わりました')
    expect(text).toContain('けさは、朝六時から、地元の人や高校生など約二百人のボランティアが、河川敷や土手のごみを拾いました')
    expect(word(238, '河川敷')).toMatchObject({ reading: 'かせんじき' })
    expect(word(238, '八千発')).toMatchObject({ reading: 'はっせんぱつ' })
    expect(reading(238)).toContain('じゅうまんにん')
  })
})
