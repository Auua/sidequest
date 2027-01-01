// The week 39 news items (content/news/day267.yaml … day273.yaml) and day files, compiled with the real dictionary.
// All seven are the town's news (the unnamed 市, the 県, an unnamed 鉄道会社, the 気象台). 台風十一号 (fictional, the
// only typhoon named) forms Mon 23 far to the south and may come close around Wednesday; Tue 24 it comes closest
// tomorrow (Wed 25) evening and night, prepare today (things on balconies inside; drinking water, food, torches,
// batteries), the 鉄道会社 decides this afternoon on a 計画運休; Wed 25 the 計画運休 from the first train, the
// 市立図書館 closed and the pools (news 262) cancelled, stay indoors, trains from the first train tomorrow; Thu 26
// 台風一過, trains as usual, fallen branches and a signboard, nobody hurt, 三十四度; Fri 27 the library busy with
// homework (open to 夜八時 to the end of the month, news 266); Sat 28 the 商店街's 夏の終わりセール (Sat–Sun); Sun 29
// the last Sunday of the holidays (2学期 from Wed 1 Sep, 防災の日; sleep rhythm).
// Off the banned list: 自由研究 and 読書感想文 (news 271's topic, as news 266), 電池 and the balcony (news 268's
// advice, as the brief), the 商店街 (news 272's topic).
// On it this week: the quests' people and places, 藤井さん's score and application, 佐藤さん's 物干し竿 and pots, the
// supermarket's bread and bottles, working from home, 大川商事's answer, まるや, the sale's goods (浴衣, うちわ, 日傘,
// サンダル, 半額, 手ぬぐい, the 会長), autumn and the 十五夜, 陽太くん's research, the diary, and the targets' phrasing.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [267, 268, 269, 270, 271, 272, 273]
const DATES: Record<number, [string, string, string]> = {
  267: ['2027-08-23', '月曜日', '二百六十七日目'],
  268: ['2027-08-24', '火曜日', '二百六十八日目'],
  269: ['2027-08-25', '水曜日', '二百六十九日目'],
  270: ['2027-08-26', '木曜日', '二百七十日目'],
  271: ['2027-08-27', '金曜日', '二百七十一日目'],
  272: ['2027-08-28', '土曜日', '二百七十二日目'],
  273: ['2027-08-29', '日曜日', '二百七十三日目'],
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
const allText = () => DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')

describe.skipIf(!hasData)('week 39 news', () => {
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
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋|京都|沖縄|九州|四国/u)
    expect(src.source).toBe('authored')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('the only typhoon is the fictional 台風十一号 (no other number, no name)', () => {
    const text = allText()
    expect(text.match(/台風[一二三四五六七八九十0-9０-９]+号/gu) ?? []).toEqual(
      expect.arrayContaining(['台風十一号']),
    )
    expect(new Set(text.match(/台風[一二三四五六七八九十0-9０-９]+号/gu))).toEqual(new Set(['台風十一号']))
    expect(text).not.toMatch(/台風[ァ-ヶー]/u)
  })
  it('names no shop, no person, no client, no railway company and no quest detail (quests own those)', () => {
    expect(allText()).not.toMatch(
      /山口|藤井|佐藤|陽太|健太|井上|高橋|鈴木|部長|松田|ハルト|中村|まるや|大川|商事|JR|グリーンハイツ|七十一点|七十点|試験|申し込|過去問|物干し|植木鉢|鉢|パン|ペットボトル|棚|スーパー|在宅|日報|パソコン|仕切り|葉っぱ|落ち葉|停電|メダカ|カエル|グラフ|水温|ビデオ通話|一月|十二月|公開|予約|見積|生姜焼き|浴衣|うちわ|日傘|サンダル|半額|手ぬぐい|会長|十五夜|月見|秋|日記|とても|別に|んじゃ|ところに|ところで|のだ|決して|ことはない|ようとし|ようとす|結果|反し|予想|気がする|ような気|なんか|なんて|んだって/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    expect(allText()).not.toContain('降り')
  })
  it('day 267: 台風十一号 formed early today far to the south; may come close around Wednesday', () => {
    const { headline, text } = item(267).src
    expect(headline).toBe('台風十一号、発生')
    expect(text).toContain('日本のはるか南の海上で、台風十一号が発生しました')
    expect(text).toContain('水曜日ごろには、この地方に近づくおそれがあります')
    expect(text).toContain('県内は晴れて暑い日が続いています')
    expect(word(267, '日本')).toMatchObject({ reading: 'にほん' })
    expect(word(267, '未明')).toMatchObject({ reading: 'みめい' })
  })
  it('day 268: closest tomorrow (Wed 25) evening into the night; prepare today; the 計画運休 decided this afternoon', () => {
    const { headline, text } = item(268).src
    expect(headline).toBe('台風、あす接近')
    expect(text).toContain('あすの夕方から夜にかけて、この地方に最も近づく見込みです')
    expect(text).toContain('あすの朝から雨と風が強くなって')
    expect(text).toContain('ベランダや庭に置いてある物は、きょうのうちに家の中に入れておきましょう')
    expect(text).toContain('飲み水やすぐに食べられる物、懐中電灯や電池なども')
    expect(text).toContain('「計画運休」を行うかどうか、きょうの午後に決める')
    expect(text).not.toContain('あさって')
    expect(word(268, '飲み水')).toMatchObject({ reading: 'のみみず' })
    expect(word(268, '最も')).toMatchObject({ reading: 'もっとも' })
  })
  it('day 269: the 計画運休 from the first train today; the library closed, the pools cancelled; stay indoors', () => {
    const { headline, text } = item(269).src
    expect(headline).toBe('台風十一号で計画運休')
    expect(text).toContain('きょうは始発から、市内を通るすべての電車の運転を止めています')
    expect(text).toContain('きょうの夕方から夜にかけて、この地方に最も近づく見込み')
    expect(text).toContain('市立図書館はきょう一日休館で、小学校のプール開放も中止になりました')
    expect(text).toContain('不要な外出は控えて')
    expect(text).toContain('あすは、線路などの安全を確かめてから、始発から運転を始める予定です')
    expect(word(269, '始発')).toMatchObject({ reading: 'しはつ' })
    expect(word(269, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260', sense: 1 })
    expect(word(269, '開放')).toMatchObject({ reading: 'かいほう', sense: 1 })
  })
  it('day 270: 台風一過; trains as usual from the first train; branches and a signboard down; nobody hurt', () => {
    const { headline, text } = item(270).src
    expect(headline).toBe('台風一過、朝から青空')
    expect(text).toContain('夜のうちにこの地方を通り過ぎて、けさは、市内に青空が広がっています')
    expect(text).toContain('電車は、始発から、ふだんどおり運転しています')
    expect(text).toContain('木の枝が落ちたり、看板が倒れたりしましたが、けがをした人はいませんでした')
    expect(text).toContain('三十四度まで気温が上がる見込み')
    expect(word(270, '台風一過')).toMatchObject({ reading: 'たいふういっか', dictId: '2031850' })
    expect(word(270, 'ふだん')).toMatchObject({ dictId: '1497180' })
    expect(word(270, 'い')).toMatchObject({ base: 'いる', dictId: '1577980' })
    expect(allText()).not.toMatch(/亡くな|死|重傷|けが人が|[0-9０-９一二三四五六七八九十]+人/u)
  })
  it('day 271: the library busy with homework; queue before opening after Wednesday\'s closure; to 夜八時 this month', () => {
    const { headline, text } = item(271).src
    expect(headline).toBe('夏休みの宿題、図書館で駆け込み')
    expect(text).toContain('市立図書館は、宿題を仕上げに来た子どもたちでにぎわっています')
    expect(text).toContain('台風で水曜日が休館になったこともあり')
    expect(text).toContain('今月いっぱい、夜八時まで開館しています')
    expect(word(271, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 5 })
    expect(word(271, '読書感想文')).toMatchObject({ reading: 'どくしょかんそうぶん' })
  })
  it('day 272: the 駅前の商店街\'s 夏の終わりセール today and tomorrow (Sat 28 – Sun 29)', () => {
    const { headline, text } = item(272).src
    expect(headline).toBe('商店街で夏の終わりセール')
    expect(text).toContain('駅前の商店街で、きょうとあすの二日間、「夏の終わりセール」が開かれます')
    expect(text).toContain('この夏の品物が、ふだんより安く売られます')
    expect(word(272, '二日間')).toMatchObject({ reading: 'ふつかかん' })
    expect(word(272, '特売品')).toMatchObject({ reading: 'とくばいひん', dictId: '1788940' })
    expect(word(272, '一日')).toMatchObject({ reading: 'いちにち', sense: 1 })
  })
  it('day 273: the last Sunday of the holidays; 二学期 from Wed 1 Sep (防災の日); sleep rhythm', () => {
    const { headline, text } = item(273).src
    expect(headline).toBe('夏休み最後の日曜日')
    expect(text).toContain('あさってで夏休みが終わって、水曜日の九月一日から、二学期が始まります')
    expect(text).toContain('九月一日は「防災の日」')
    expect(text).toContain('学校のある日と同じ時間に起きるようにしましょう')
    expect(word(273, '一日')).toMatchObject({ reading: 'ついたち' })
    expect(word(273, '間')).toMatchObject({ reading: 'あいだ' })
    expect(word(273, '始業式')).toMatchObject({ reading: 'しぎょうしき' })
  })
})
