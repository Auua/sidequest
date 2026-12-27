// The week 27 news items (content/news/day183.yaml … day189.yaml) and day files, compiled with the real dictionary.
// 六月から電気代値上がり (about 二百円 a month; 除湿 settings, filters), 衣替え and クールビズ from today (二十八度; to
// September), the 和歌山 梅 harvest (南高梅; green for syrup, ripe for 梅干し), 歯と口の健康週間 from tomorrow (4–10 June;
// free check-ups at the 保健センター; floss; every six months), a new bookshop in the 駅前の商店街 tomorrow (two floors;
// a children's corner; 十時), the 公民館's 梅仕事教室 (about 二十組), and 紫陽花 nearly at their best (月見寺; mid-June).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [183, 184, 185, 186, 187, 188, 189]
const DATES: Record<number, [string, string, string]> = {
  183: ['2027-05-31', '月曜日', '百八十三日目'],
  184: ['2027-06-01', '火曜日', '百八十四日目'],
  185: ['2027-06-02', '水曜日', '百八十五日目'],
  186: ['2027-06-03', '木曜日', '百八十六日目'],
  187: ['2027-06-04', '金曜日', '百八十七日目'],
  188: ['2027-06-05', '土曜日', '百八十八日目'],
  189: ['2027-06-06', '日曜日', '百八十九日目'],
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

describe.skipIf(!hasData)('week 27 news', () => {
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
    expect(text).not.toMatch(/山口|藤井|佐藤|陽太|大川|井上|山田|農園|蓮/u)
  })
  it('day 183: electricity up from 1 June, about 二百円 a month; 除湿 and filters; pins', () => {
    const { headline, text } = item(183).src
    expect(headline).toBe('六月から電気代値上がり')
    expect(text).toContain('あすの六月一日から、電気代が少し上がります')
    expect(text).toContain('一か月あたりおよそ二百円の値上がり')
    expect(word(183, '六月一日')).toMatchObject({ reading: 'ろくがつついたち', gloss: 'the first of June' })
    expect(all(183, '電気代')).toHaveLength(3)
    expect(all(183, '電気代').every((t) => t.reading === 'でんきだい' && t.dictId === '1443100')).toBe(true)
    expect(word(183, '一か月')).toMatchObject({ reading: 'いっかげつ' })
    expect(word(183, '間')).toMatchObject({ reading: 'あいだ', dictId: '1215230', sense: 1 })
    expect(word(183, '除湿機')).toMatchObject({ reading: 'じょしつき', dictId: '1711250' })
    expect(word(183, '除湿')).toMatchObject({ reading: 'じょしつ', dictId: '1711240' })
    expect(word(183, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 184: summer uniforms and クールビズ from today; 二十八度; to September', () => {
    const { headline, text } = item(184).src
    expect(headline).toBe('衣替え、制服も夏に')
    expect(text).toContain('制服が夏服に変わり')
    expect(text).toContain('きょうから「クールビズ」も始まりました')
    expect(text).toContain('九月まで、ネクタイや上着はなくてもよく')
    expect(text).toContain('二十八度を目安に')
    expect(word(184, '半袖')).toMatchObject({ reading: 'はんそで' })
    expect(word(184, 'クールビズ')?.dictId).toBeDefined()
    expect(word(184, '目安')).toMatchObject({ dictId: '1535280', sense: 1 })
  })
  it('day 185: the 和歌山 harvest; 南高梅; green for syrup, ripe for 梅干し; pins', () => {
    const { headline, text } = item(185).src
    expect(headline).toBe('梅の実、収穫始まる')
    expect(text).toContain('和歌山県で、梅の実の収穫が始まりました')
    expect(text).toContain('梅シロップや梅酒には青い実が、梅干しには木の上で黄色く熟した実が')
    expect(word(185, '南高梅')).toMatchObject({ reading: 'なんこううめ' })
    expect(word(185, '南高梅')?.gloss).toBeDefined()
    expect(all(185, '実').length).toBeGreaterThanOrEqual(5)
    expect(all(185, '実').every((t) => t.reading === 'み' && t.dictId === '1320810')).toBe(true)
    expect(word(185, '実は')).toBeUndefined()
    expect(word(185, '摘ん')).toMatchObject({ dictId: '1437060' })
  })
  it('day 186: 歯と口の健康週間 4–10 June from tomorrow; free check-ups; floss; every six months; pins', () => {
    const { headline, text } = item(186).src
    expect(headline).toBe('歯と口の健康週間、あすから')
    expect(text).toContain('あすの六月四日から十日までは')
    expect(text).toContain('保健センターで無料の歯の検診')
    expect(text).toContain('デンタルフロス')
    expect(text).toContain('半年に一度は歯医者で検診')
    expect(word(186, '六月四日')).toMatchObject({ reading: 'ろくがつよっか', gloss: 'the fourth of June' })
    expect(word(186, '十日')).toMatchObject({ reading: 'とおか' })
    expect(word(186, '間')).toMatchObject({ reading: 'あいだ' })
  })
  it('day 187: a new bookshop in the 駅前の商店街 tomorrow; two floors; children\'s corner; no shop name', () => {
    const { headline, text } = item(187).src
    expect(headline).toBe('駅前に新しい本屋')
    expect(text).toContain('あすの土曜日、駅前の商店街に新しい本屋が開店します')
    expect(text).toContain('二階建て')
    expect(text).toContain('子ども向けの本を集めたコーナー')
    expect(text).not.toMatch(/「[^」]*(書店|堂|ブックス)/u)
    expect(all(187, '本屋')).toHaveLength(3)
    expect(word(187, '寄っ')).toMatchObject({ reading: 'よっ', dictId: '1219680', sense: 2 })
    expect(word(187, '開け')).toMatchObject({ dictId: '1202450', sense: 1 })
  })
  it('day 188: the 公民館\'s 梅仕事教室 today; families; ヘタ and 竹串; 十日後; pins', () => {
    const { headline, text } = item(188).src
    expect(headline).toBe('町内で梅仕事教室')
    expect(text).toContain('町内の公民館で「梅仕事教室」が開かれました')
    expect(text).toContain('梅干しの作り方の説明')
    expect(word(188, '公民館')).toMatchObject({ reading: 'こうみんかん' })
    expect(word(188, '竹串')).toMatchObject({ reading: 'たけぐし', dictId: '1422270' })
    expect(word(188, '氷砂糖')).toMatchObject({ reading: 'こおりざとう' })
    expect(word(188, '二十組')).toMatchObject({ reading: 'にじゅっくみ', gloss: 'twenty groups' })
    expect(word(188, '十日後')).toMatchObject({ reading: 'とおかご' })
    expect(word(188, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 189: 紫陽花 nearly at their best; 月見寺 about 千株; mid-June; pins', () => {
    const { headline, text } = item(189).src
    expect(headline).toBe('紫陽花、見ごろ近く')
    expect(text).toContain('月見町にある月見寺では')
    expect(text).toContain('およそ千株の紫陽花')
    expect(text).toContain('見ごろは六月の半ばごろ')
    expect(all(189, '紫陽花')).toHaveLength(4)
    expect(all(189, '紫陽花').every((t) => t.reading === 'あじさい')).toBe(true)
    expect(all(189, '見ごろ').every((t) => t.reading === 'みごろ' && t.dictId === '1259590')).toBe(true)
    expect(word(189, '一週間')).toMatchObject({ reading: 'いっしゅうかん' })
    expect(word(189, '月見寺')).toMatchObject({ reading: 'つきみでら' })
    expect(word(189, '月見町')).toMatchObject({ reading: 'つきみちょう' })
  })
})
