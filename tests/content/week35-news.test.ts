// The week 35 news items (content/news/day239.yaml … day245.yaml) and day files, compiled with the real dictionary.
// A 熱中症警戒アラート for the 県 today (三十二度 by 十時, 三十六度 expected), summer 電気代 tips (one degree up ≈ 一割 less,
// curtains, 扇風機 with the エアコン, don't overdo it), the 県's スイカ shipments at their peak (about 七キロ, stripes and a
// high ポン), the 市民プール open until 夜八時 all August (first year, same price), the 商店街's 夏祭り tomorrow and Sunday
// (盆踊り 六時〜九時 in the 駅前の広場, the 櫓 going up, 屋台), tonight's 盆踊り (a 五メートル 櫓, the town's old 音頭, steps
// taught, a cooler evening, the 会長's words), and the お盆 帰省ラッシュ forecast (peak Fri 13 Aug; roads 十三日・十四日 down,
// 十五日・十六日 back).
// エアコン and 屋台 come off week 34's banned list: news 239, 240 and 243 use them in general terms. 盆踊り, 夏祭り, 帰省 and
// 会長 (unnamed, as news 146) are news topics, not quest details.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [239, 240, 241, 242, 243, 244, 245]
const DATES: Record<number, [string, string, string]> = {
  239: ['2027-07-26', '月曜日', '二百三十九日目'],
  240: ['2027-07-27', '火曜日', '二百四十日目'],
  241: ['2027-07-28', '水曜日', '二百四十一日目'],
  242: ['2027-07-29', '木曜日', '二百四十二日目'],
  243: ['2027-07-30', '金曜日', '二百四十三日目'],
  244: ['2027-07-31', '土曜日', '二百四十四日目'],
  245: ['2027-08-01', '日曜日', '二百四十五日目'],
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

describe.skipIf(!hasData)('week 35 news', () => {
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
      /山口|藤井|葵|佐藤|中島|美和|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|本配属|梅酒|かき氷|和菓子屋|名刺|古紙|提案|見積|明細|ミニトマト|トマト|バジル|フィルター|本屋|ずんだ|かまぼこ|駅員|朝会|打ち合わせ|通路側|号車|基本情報|試験|仏壇|迎え火|冷やし|ラーメン|期末|休暇|あさがお|帯|東口|JR|林|暑中|見舞い|はがき|郵便局|切手|インターン|台湾|中国語|浴衣|着付け|下駄|草履|読書感想文|スーパー|桜|橋|シート|一万発|うなぎ|うな重|はなみずき|扇子|寄せ書き|発表|報連相|予約システム|デパート|お土産|長靴|田んぼ|おばあちゃん|手をつな|熱帯夜|タイマー|窓側/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 239: a 熱中症警戒アラート for the 県 today (Mon 26 July); 三十二度 by 十時, 三十六度 expected; エアコン and water', () => {
    const { headline, text } = item(239).src
    expect(headline).toBe('県内に熱中症警戒アラート')
    expect(text).toContain('きょう、県内に「熱中症警戒アラート」が出されました')
    expect(text).toContain('熱中症になる危険がとても高いと予想される日に出されます')
    expect(text).toContain('午前十時の時点で気温がすでに三十二度を超え、午後には三十六度まで上がる見込みです')
    expect(text).toContain('のどがかわく前に、こまめに水を飲むことが大切です')
    expect(reading(239)).toContain('ねっちゅうしょうけいかいあらーと')
  })
  it('day 240: summer 電気代: one degree up cuts about 一割; curtains in the daytime; 扇風機 with the エアコン; no overdoing it', () => {
    const { headline, text } = item(240).src
    expect(headline).toBe('夏の電気代、節約のコツ')
    expect(text).toContain('エアコンの設定温度を一度上げるだけで、電気代を一割ほど減らすことができる')
    expect(text).toContain('昼間はカーテンを閉めて')
    expect(text).toContain('扇風機をエアコンといっしょに使って、部屋の空気を回す')
    expect(text).toContain('我慢しすぎると熱中症になる危険がある')
    expect(text).not.toMatch(/円/u)
    expect(reading(240)).toContain('せんぷうき')
  })
  it('day 241: the 県\'s スイカ shipments at their peak; about 七キロ, picked by hand; sweet after the dry weather; stripes and a high ポン', () => {
    const { headline, text } = item(241).src
    expect(headline).toBe('スイカの出荷、最盛期に')
    expect(text).toContain('県内のスイカの産地で、出荷が最盛期を迎えています')
    expect(text).toContain('重さ七キロほどの大きなスイカを、一つずつ手で収穫していました')
    expect(text).toContain('しまの模様がはっきりしていて、たたくとポンと高い音がするものがいい')
    expect(reading(241)).toContain('さいせいき')
  })
  it('day 242: the 市民プール open until 夜八時 for all of August (usually 五時); the first year; same price; watch small children', () => {
    const { headline, text } = item(242).src
    expect(headline).toBe('市民プール、夜も営業')
    expect(text).toContain('市民プールは、八月の一か月間、夜も営業します')
    expect(text).toContain('ふだんは夕方五時までですが、八月は夜八時まで泳ぐことができます')
    expect(text).toContain('市は今年初めて夜の営業を決めました')
    expect(text).toContain('料金は昼と同じで')
    expect(reading(242)).toContain('いっかげつかん')
  })
  it('day 243: the 商店街\'s 夏祭り tomorrow and Sunday; 盆踊り Sat 六時〜九時 in the 駅前の広場; the 櫓 going up; 屋台 both days', () => {
    const { headline, text } = item(243).src
    expect(headline).toBe('商店街の夏祭り、あすから')
    expect(text).toContain('駅前の商店街で、あすとあさっての二日間、夏祭りが開かれます')
    expect(text).toContain('あすの夜は、駅前の広場で盆踊りがあり、六時から九時まで、だれでも参加することができます')
    expect(text).toContain('盆踊りの櫓を組み立てる作業')
    expect(text).toContain('焼きそばや金魚すくいなどの屋台が並びます')
    expect(word(243, '櫓')).toMatchObject({ reading: 'やぐら' })
    expect(word(243, '二日間')?.reading ?? reading(243)).toContain('ふつかかん')
  })
  it('day 244: tonight 六時〜九時 the 盆踊り; a 櫓 about 五メートル; the town\'s old 音頭; steps taught; cooler evening; the 会長', () => {
    const { headline, text } = item(244).src
    expect(headline).toBe('商店街で盆踊り')
    expect(text).toContain('今夜六時から九時まで、駅前の広場で、商店街の夏祭りの盆踊りが行われます')
    expect(text).toContain('高さ五メートルほどの櫓が立っています')
    expect(text).toContain('昔からこの町に伝わる音頭に合わせて、櫓の周りを輪になって踊ります')
    expect(text).toContain('踊ったことがない人には、商店街の人が踊り方を教えてくれます')
    expect(text).toContain('夜は少し涼しくなる見込みです')
    expect(text).toContain('商店街の会長は')
    expect(text).not.toMatch(/「[^」]*音頭」/u)
    expect(word(244, '櫓')).toMatchObject({ reading: 'やぐら' })
    expect(word(244, '一日')).toMatchObject({ reading: 'いちにち' })
    expect(reading(244)).toContain('ぼんおどり')
  })
  it('day 245: today is 1 August; the お盆 帰省ラッシュ peaks Fri 13 Aug; few reserved seats left; roads 十三日・十四日 down, 十五日・十六日 back', () => {
    const { headline, text } = item(245).src
    expect(headline).toBe('お盆の帰省ラッシュ、予想')
    expect(text).toContain('きょうから八月です')
    expect(text).toContain('帰省ラッシュは、今月十三日の金曜日にピークになる見込みです')
    expect(text).toContain('指定席の残りが少なくなっていて')
    expect(text).toContain('十三日と十四日に下りで長い渋滞が予想され、帰りの上りは、十五日と十六日に混む見込みです')
    expect(word(245, '十四日')).toMatchObject({ reading: 'じゅうよっか' })
    expect(reading(245)).toContain('きせいらっしゅ')
  })
})
