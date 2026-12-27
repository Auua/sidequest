// The week 29 news items (content/news/day197.yaml … day203.yaml) and day files, compiled with the real dictionary.
// 父の日 counters at the デパート and 商店街 (扇子, 麦わら帽子, 甚平; smartphone gifts), a 梅雨の晴れ間 for one day
// (futons out ten to three), the 市立図書館's 読書感想文 course (Sat 3 July, 十時, years 3–6, first thirty, by phone
// from today), postage up from 1 October (はがき 八十五円→九十五円, letters 百十円→百二十円; parcels unchanged), the
// weekend forecast (Saturday rain early, clearing before noon; Sunday sunny, 三十二度), a national IT exam on computers at
// test centres (result on screen), and 父の日 (a survey: 自分の時間 first, 休み second).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [197, 198, 199, 200, 201, 202, 203]
const DATES: Record<number, [string, string, string]> = {
  197: ['2027-06-14', '月曜日', '百九十七日目'],
  198: ['2027-06-15', '火曜日', '百九十八日目'],
  199: ['2027-06-16', '水曜日', '百九十九日目'],
  200: ['2027-06-17', '木曜日', '二百日目'],
  201: ['2027-06-18', '金曜日', '二百一日目'],
  202: ['2027-06-19', '土曜日', '二百二日目'],
  203: ['2027-06-20', '日曜日', '二百三日目'],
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
const all = (day: number, surface: string) => words(day).filter((t) => t.surface === surface)

describe.skipIf(!hasData)('week 29 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored and names no real city', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('names no shop, no person and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.text).join('')
    expect(text).not.toMatch(/山口|藤井|佐藤|陽太|井上|高橋|鈴木|部長|蓮|ハルト|まるや|さくら台|郵便局/u)
  })
  it('never says 落ちる or すべる (canon 193), nor a fail', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(/落ち|すべ|滑|不合格/u)
  })
  it('day 197: 父の日 Sun 20 June; bigger counters at the デパート and 商店街; 扇子, 麦わら帽子, 甚平; pins', () => {
    const { headline, text } = item(197).src
    expect(headline).toBe('父の日の売り場、広がる')
    expect(text).toContain('今週の日曜日、六月二十日は「父の日」です')
    expect(text).toContain('駅前のデパートや商店街では、父の日の売り場が先週より広くなり')
    expect(text).toContain('扇子や麦わら帽子、甚平など')
    expect(text).toContain('暑がりのお父さん')
    expect(text).toContain('スマートフォンで簡単に贈ることができるギフト')
    expect(word(197, '六月二十日')).toMatchObject({ reading: 'ろくがつはつか', gloss: 'the twentieth of June' })
    expect(word(197, '商店街')).toMatchObject({ reading: 'しょうてんがい', dictId: '1347190' })
    expect(word(197, 'スマートフォン')).toMatchObject({ dictId: '2304550' })
    expect(word(197, '甚平')).toMatchObject({ reading: 'じんべい' })
  })
  it('day 198: a 梅雨の晴れ間 today only; futons out from ten to three; pins', () => {
    const { headline, text } = item(198).src
    expect(headline).toBe('梅雨の晴れ間、布団干し')
    expect(text).toContain('日曜日の大雨のあと、きょうは朝から青空が広がり、梅雨の晴れ間となりました')
    expect(text).toContain('晴れるのはきょう一日だけで、あすからはまた雲が広がりやすくなる見込みです')
    expect(text).toContain('午前十時ごろから午後三時ごろまで')
    expect(word(198, '晴れ間')).toMatchObject({ reading: 'はれま', dictId: '1376480' })
    expect(word(198, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(198, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260', sense: 0 })
    expect(word(198, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 199: the 市立図書館\'s 読書感想文 course, Sat 3 July 十時, years 3–6, first thirty, by phone; pins', () => {
    const { headline, text } = item(199).src
    expect(headline).toBe('図書館で読書感想文の講座')
    expect(text).toContain('市立図書館は、小学生のための「読書感想文の書き方講座」を開きます')
    expect(text).toContain('講座は七月三日の土曜日、午前十時から一時間半で、三年生から六年生までが対象です')
    expect(text).toContain('参加は無料で、先着三十人、きょうから電話で申し込む')
    expect(word(199, '七月三日')).toMatchObject({ reading: 'しちがつみっか', gloss: 'the third of July' })
    expect(all(199, '読書感想文')).toHaveLength(2)
    expect(all(199, '読書感想文').every((t) => t.reading === 'どくしょかんそうぶん' && t.dictId === '2727560')).toBe(true)
    expect(word(199, '感想文')).toMatchObject({ reading: 'かんそうぶん', dictId: '1683220' })
    expect(word(199, '開き')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 200: postage up from 1 October; はがき 85→95円, letters 110→120円; parcels unchanged; pins', () => {
    const { headline, text } = item(200).src
    expect(headline).toBe('郵便料金、秋に改定へ')
    expect(text).toContain('十月一日から上がることになりました')
    expect(text).toContain('はがきは今の八十五円から九十五円に、定形の手紙は百十円から百二十円になります')
    expect(text).toContain('小包の料金は、今回は変わらない')
    expect(word(200, '十月一日')).toMatchObject({ reading: 'じゅうがつついたち', gloss: 'the first of October' })
    expect(word(200, '人件費')).toMatchObject({ reading: 'じんけんひ', dictId: '1367180' })
    expect(word(200, '定形')).toMatchObject({ dictId: '1598250', sense: 1 })
    expect(word(200, '小包')).toMatchObject({ reading: 'こづつみ' })
  })
  it('day 201: Saturday rain early, clearing before noon; Sunday sunny, 三十二度; no 降り (read おり); pins', () => {
    const { headline, text } = item(201).src
    expect(headline).toBe('週末は雨のち晴れ')
    expect(text).toContain('あすの土曜日は、朝のうちは雨ですが、昼前にはやんで、午後は晴れ間が出る見込みです')
    expect(text).toContain('あさっての日曜日は朝から晴れて、気温が三十二度まで上がり')
    expect(text).not.toContain('降り')
    expect(word(201, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(201, '出る')).toMatchObject({ dictId: '1338240', sense: 4 })
    expect(word(201, '戻る')).toMatchObject({ dictId: '1535880', sense: 1 })
  })
  it('day 202: a national IT exam on computers at test centres; the result on screen; no real exam named; pins', () => {
    const { headline, text } = item(202).src
    expect(headline).toBe('資格試験、全国で')
    expect(text).toContain('全国のテストセンターで、IT関係の国家資格の試験が行われています')
    expect(text).toContain('最後に画面で結果を知ることができます')
    expect(text).not.toMatch(/パスポート|情報処理|基本情報|応用情報/u)
    expect(all(202, '受験者')).toHaveLength(2)
    expect(all(202, '受験者').every((t) => t.reading === 'じゅけんしゃ' && t.dictId === '1697890')).toBe(true)
    expect(all(202, '受ける').every((t) => t.dictId === '1329590' && t.sense === 4)).toBe(true)
  })
  it('day 203: 父の日; a survey of 千人: 自分の時間 first, 休み second; pins', () => {
    const { headline, text } = item(203).src
    expect(headline).toBe('父の日、ほしいのは「時間」')
    expect(text).toContain('きょう六月二十日は「父の日」です')
    expect(text).toContain('一番多かったのは「自分の時間」で、二番目は「休み」でした')
    expect(text).toContain('きょうは朝から晴れて暑くなり')
    expect(word(203, '六月二十日')).toMatchObject({ reading: 'ろくがつはつか', gloss: 'the twentieth of June' })
    expect(word(203, '聞い')).toMatchObject({ dictId: '1591110', sense: 2 })
  })
})
