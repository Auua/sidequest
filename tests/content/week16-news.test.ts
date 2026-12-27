// The week 16 news items (content/news/day106.yaml … day112.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): the cherry buds swelling (the 気象台's 標本木 not yet open; 開花 still about 24 Mar),
// year-end road works (water-pipe works close part of the 駅前の大通り to cars and people from today until 31 Mar; a detour
// map), elementary school graduations today and tomorrow, 中央公園's 花見 rules (spot-keeping from 6 a.m. on the day, no
// unattended sheets, no fire, rubbish home, until 10 p.m., no breaking branches), the 市役所's April transfers, the spring
// 三連休 (月見町 an hour away by train: 月見寺, old streets, そば; more evening trains home), and 春分の日 (お彼岸, おはぎ).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [106, 107, 108, 109, 110, 111, 112]
const DATES: Record<number, [string, string, string]> = {
  106: ['2027-03-15', '月曜日', '百六日目'],
  107: ['2027-03-16', '火曜日', '百七日目'],
  108: ['2027-03-17', '水曜日', '百八日目'],
  109: ['2027-03-18', '木曜日', '百九日目'],
  110: ['2027-03-19', '金曜日', '百十日目'],
  111: ['2027-03-20', '土曜日', '百十一日目'],
  112: ['2027-03-21', '日曜日', '百十二日目'],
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

describe.skipIf(!hasData)('week 16 news', () => {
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
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('day 106: the buds swell; the 標本木 not yet open (five or six flowers to announce); 開花 still about 三月二十四日; pins', () => {
    const { headline, text } = item(106).src
    expect(headline).toBe('桜のつぼみ、大きくふくらむ')
    expect(text).toContain('まだ一つも花が咲いていません')
    expect(text).toContain('気象台によると、標本木で花が五つか六つ咲くと、開花を発表するそうです')
    expect(text).toContain('予想どおり、三月二十四日ごろになる見込みです')
    expect(all(106, '標本木').every((t) => t.reading === 'ひょうほんぼく')).toBe(true)
    expect(all(106, 'つぼみ').every((t) => t.dictId === '1571800' && t.sense === 0)).toBe(true)
    expect(word(106, '二十四日')).toMatchObject({ reading: 'にじゅうよっか', dictId: '1629300', sense: 0 })
    expect(word(106, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
    expect(word(106, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 107: year-end road works; from today part of the 駅前の大通り closed to cars and people until 三月三十一日; detour map; pins', () => {
    const { headline, text } = item(107).src
    expect(headline).toBe('年度末、道路工事が増える')
    expect(text).toContain('きょうから水道管の工事が始まって、駅前の大通りの一部が、三月三十一日まで通行止めになります')
    expect(text).toContain('車だけでなく、歩く人も通れない')
    expect(text).toContain('迂回路の地図を見て、回り道をしてください')
    expect(word(107, '三十一日')?.reading).toBe('さんじゅういちにち')
    expect(word(107, '通行止め')).toMatchObject({ reading: 'つうこうどめ', dictId: '1433190' })
    expect(word(107, '水道管')).toMatchObject({ reading: 'すいどうかん', dictId: '1371940' })
    expect(word(107, '迂回路')).toMatchObject({ reading: 'うかいろ', dictId: '1930480' })
    expect(word(107, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 108: elementary graduations today and tomorrow; photos at the school gate in blazers or はかま; pins', () => {
    const { headline, text } = item(108).src
    expect(headline).toContain('小学校の卒業式')
    expect(text).toContain('きょうとあしたは、市内のほとんどの小学校で卒業式があります')
    expect(text).toContain('校門の前で、ブレザーやはかまを着た六年生が、家族と記念写真を撮っていました')
    expect(text).toContain('四月からは中学生')
    expect(all(108, '卒業式').every((t) => t.reading === 'そつぎょうしき' && t.dictId === '1405920')).toBe(true)
    expect(all(108, '一人').every((t) => t.reading === 'ひとり' && t.dictId === '1576150' && t.sense === 0)).toBe(true)
    expect(word(108, '記念写真')).toMatchObject({ reading: 'きねんしゃしん', dictId: '1919570' })
    expect(word(108, 'はかま')).toMatchObject({ dictId: '1267440', sense: 0 })
    expect(word(108, '六年間')?.reading).toBe('ろくねんかん')
  })
  it('day 109: 中央公園\'s 花見 rules match story ruling 5 (6 a.m. on the day, no unattended sheets, no fire, rubbish home, until 10 p.m.)', () => {
    const { headline, text } = item(109).src
    expect(headline).toBe('花見の場所取り、ルールを守って')
    expect(text).toContain('中央公園の管理事務所')
    expect(text).toContain('場所取りができるのは、花見をする当日の朝六時からです')
    expect(text).toContain('シートだけを置いて、その場所を離れることは禁止です')
    expect(text).toContain('バーベキューなど火を使うことはできません')
    expect(text).toContain('ゴミは必ず持ち帰ってください')
    expect(text).toContain('花見ができるのは夜十時まで')
    expect(text).toContain('桜の枝を折らない')
    expect(word(109, '場所取り')).toMatchObject({ reading: 'ばしょとり', dictId: '2838793' })
  })
  it('day 110: the 市役所\'s April transfers (about 300 staff); goodbyes at companies; small sweets at the 和菓子屋; pins', () => {
    const { headline, text } = item(110).src
    expect(headline).toBe('異動のあいさつ、各地で')
    expect(text).toContain('四月一日の人事異動を発表しました')
    expect(text).toContain('お世話になった人にあいさつをして回る')
    expect(text).toContain('配りやすいお菓子が人気です')
    expect(word(110, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
    expect(word(110, '人事異動')).toMatchObject({ reading: 'じんじいどう', dictId: '1367890' })
    expect(word(110, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 111: the 三連休; 月見町 an hour away by train (月見寺, old streets, そば); more evening trains home; pins', () => {
    const { headline, text } = item(111).src
    expect(headline).toBe('春の三連休、行楽地にぎわう')
    expect(text).toContain('きょうから月曜日まで、春の三連休です')
    expect(text).toContain('市内から電車で一時間ほどの月見町では、古いお寺の月見寺や、昔の町並み')
    expect(text).toContain('月見町はそばが有名で')
    expect(text).toContain('夕方の帰りの電車を増やす')
    expect(text).not.toMatch(/朝の電車を増やす|臨時/u) // day111-day-trip: one direct 各駅停車 in the morning
    expect(all(111, '三連休').every((t) => t.reading === 'さんれんきゅう' && t.dictId === '2660600')).toBe(true)
    expect(word(111, '行楽地')).toMatchObject({ reading: 'こうらくち', dictId: '1631380' })
    expect(all(111, '月見町').every((t) => t.reading === 'つきみちょう')).toBe(true)
    expect(word(111, '月見寺')?.reading).toBe('つきみでら')
    expect(word(111, '三日間')?.reading).toBe('みっかかん')
    expect(word(111, '間')).toMatchObject({ reading: 'あいだ', dictId: '1215230', sense: 1 })
    expect(word(111, 'そう')?.dictId).toBe('1006610')
  })
  it('day 112: 春分の日 (day and night about equal); お彼岸, graves, おはぎ; 暑さ寒さも彼岸まで; pins', () => {
    const { headline, text } = item(112).src
    expect(headline).toContain('春分の日')
    expect(text).toContain('昼と夜の長さがほぼ同じになります')
    expect(text).toContain('一週間はお彼岸で、お墓参りに行く人が多い時期です')
    expect(text).toContain('おはぎがよく売れています')
    expect(all(112, 'お彼岸').every((t) => t.reading === 'おひがん' && t.dictId === '1483100' && t.sense === 0)).toBe(true)
    expect(word(112, '春分の日')).toMatchObject({ reading: 'しゅんぶんのひ', dictId: '1341170' })
    expect(word(112, 'おはぎ')).toMatchObject({ reading: 'おはぎ', dictId: '2075920' }) // not はぎ "bush clover"
    expect(word(112, '暑さ寒さも彼岸まで')?.dictId).toBe('2417900')
    expect(word(112, 'そう')?.dictId).toBe('1006610')
  })
})
