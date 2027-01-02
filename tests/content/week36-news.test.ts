// The week 36 news items (content/news/day246.yaml … day252.yaml) and day files, compiled with the real dictionary.
// The 二の丑 today (queues at the 市's うなぎ屋; 土用 ≈ 十八日, 丑の日 every 十二日, so two this year: 七月二十一日 and
// 八月二日), summer courses for children at the 市立図書館 (自由研究) and the 公民館 (crafts; free, book by phone the day
// before), the 県大会 final of 高校野球 today (fictional みどり野高校 and かもめ台高校; the winner goes to the 全国大会),
// the 市's twelfth 猛暑日 (三十七度, the year's hottest; the most on record by this time; 八人 to hospital), 残暑見舞い from
// 立秋 on Sun 8 Aug (the 郵便局's tip: a card posted now may arrive after 立秋), お盆 flower prices up (菊 about 二割 dearer
// after the heat), and 立秋 today with the heat going on (about 三十五度 through the お盆 week; afternoon thunder showers).
// Off week 35's banned list: うなぎ (news 246), 暑中, 見舞い, はがき and 郵便局 (news 250) are this week's news topics.
// On it this week: the quests' 手順書, 宅配便, 過去問, 課長, 台中, ボタン, 社会人, 六十点, 合格, 日傘, 手ぬぐい, 焼き菓子,
// 羊羹, 金魚飴, ほこり, 詰め込, 冷蔵庫, 墓参り, 若葉台, 残暑見舞いを書 (the 田中先輩 LINE), 水やり.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [246, 247, 248, 249, 250, 251, 252]
const DATES: Record<number, [string, string, string]> = {
  246: ['2027-08-02', '月曜日', '二百四十六日目'],
  247: ['2027-08-03', '火曜日', '二百四十七日目'],
  248: ['2027-08-04', '水曜日', '二百四十八日目'],
  249: ['2027-08-05', '木曜日', '二百四十九日目'],
  250: ['2027-08-06', '金曜日', '二百五十日目'],
  251: ['2027-08-07', '土曜日', '二百五十一日目'],
  252: ['2027-08-08', '日曜日', '二百五十二日目'],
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

describe.skipIf(!hasData)('week 36 news', () => {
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
      /山口|藤井|葵|佐藤|中島|美和|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|本配属|梅酒|かき氷|和菓子屋|名刺|古紙|提案|見積|明細|ミニトマト|トマト|バジル|フィルター|本屋|ずんだ|かまぼこ|駅員|朝会|打ち合わせ|通路側|号車|基本情報|試験|仏壇|迎え火|冷やし|ラーメン|期末|休暇|あさがお|帯|東口|JR|林|切手|インターン|台湾|中国語|浴衣|着付け|下駄|草履|読書感想文|スーパー|桜|橋|シート|一万発|うな重|はなみずき|扇子|寄せ書き|発表|報連相|予約システム|デパート|お土産|長靴|田んぼ|おばあちゃん|手をつな|熱帯夜|タイマー|窓側|手順書|宅配便|過去問|課長|台中|ボタン|社会人|六十点|合格|日傘|手ぬぐい|焼き菓子|羊羹|金魚飴|ほこり|詰め込|冷蔵庫|墓参り|若葉台|残暑見舞いを書|水やり/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 246: the 二の丑 today; queues at the 市\'s うなぎ屋 from before noon; why two (土用 ≈ 十八日, every 十二日); 21 July and 2 Aug', () => {
    const { headline, text } = item(246).src
    expect(headline).toBe('二の丑、うなぎ店に列')
    expect(text).toContain('きょうは、今年二回目の「土用の丑の日」で、「二の丑」とも呼ばれています')
    expect(text).toContain('昼前から店の前に長い列ができていました')
    expect(text).toContain('土用は立秋の前の十八日ほどの期間で、丑の日は十二日ごとに回ってくるため')
    expect(text).toContain('七月二十一日と、きょうの八月二日が丑の日になりました')
    expect(text).not.toMatch(/円|値段/u)
    expect(word(246, '二日')).toMatchObject({ reading: 'ふつか' })
    expect(word(246, '間')).toMatchObject({ reading: 'あいだ' })
    expect(word(246, '十八日')).toMatchObject({ reading: 'じゅうはちにち', sense: 1 })
  })
  it('day 247: summer courses for children at the 市立図書館 (自由研究, 調べ方) and the 公民館 (工作); free; book by phone the day before', () => {
    const { headline, text } = item(247).src
    expect(headline).toBe('夏休みの子ども向け講座')
    expect(text).toContain('市立図書館と公民館で、この夏もいろいろな講座が開かれています')
    expect(text).toContain('自由研究のテーマの決め方や、本を使った調べ方')
    expect(text).toContain('牛乳パックやペットボトルを使って、おもちゃや小物入れを作る工作の講座が人気です')
    expect(text).toContain('講座はどれも無料ですが')
    expect(text).toContain('前の日までに電話で申し込む必要があります')
    expect(word(247, '小物入れ')).toMatchObject({ reading: 'こものいれ' })
    expect(word(247, '市立')).toMatchObject({ reading: 'しりつ' })
  })
  it('day 248: the 高校野球 県大会 final today at the 県営球場 (fictional みどり野高校 and かもめ台高校); the winner to the 全国大会', () => {
    const { headline, text } = item(248).src
    expect(headline).toBe('高校野球の県大会、きょう決勝')
    expect(text).toContain('夏の高校野球の県大会は、きょう、県営球場で決勝が行われます')
    expect(text).toContain('初めてここまで勝ち上がったみどり野高校と、二年ぶりの優勝を目指すかもめ台高校です')
    expect(text).toContain('勝ったチームは、県の代表として、全国大会に出場します')
    expect(text).toContain('試合は午後一時に始まる予定で')
    expect(text).not.toMatch(/甲子園/u)
    expect(word(248, 'みどり野')).toMatchObject({ reading: 'みどりの' })
    expect(word(248, 'かもめ台')).toMatchObject({ reading: 'かもめだい' })
  })
  it('day 249: the 市 at 三十七度, the year\'s hottest; its twelfth 猛暑日, the most on record by this time; 八人 to hospital; advice', () => {
    const { headline, text } = item(249).src
    expect(headline).toBe('猛暑日、今年最多の十二回目')
    expect(text).toContain('市内の最高気温は三十七度まで上がり、今年一番の暑さになりました')
    expect(text).toContain('気温が三十五度以上の猛暑日は、今年これで十二回目で')
    expect(text).toContain('記録が残っている中で最も多くなりました')
    expect(text).toContain('市内で八人が熱中症の疑いで病院に運ばれた')
    expect(text).toContain('部屋の温度計を見て、早めにエアコンを使う')
    expect(word(249, '十二回目')).toMatchObject({ reading: 'じゅうにかいめ' })
    expect(word(249, '温度計')).toMatchObject({ reading: 'おんどけい' })
  })
  it('day 250: 立秋 on Sun 8 Aug; 暑中見舞い before, 残暑見舞い from then; the 郵便局: a card posted now may arrive after 立秋', () => {
    const { headline, text } = item(250).src
    expect(headline).toBe('立秋からは「残暑見舞い」')
    expect(text).toContain('あさって八日の日曜日は、暦の上で秋が始まる「立秋」です')
    expect(text).toContain('立秋の前までは「暑中見舞い」ですが、立秋からは「残暑見舞い」になります')
    expect(text).toContain('相手に届くのが立秋のあとになることがあるため、「残暑見舞い」として書いたほうがいい')
    expect(text).toContain('八月末までに届くように出すのが一般的です')
    expect(word(250, '八日')).toMatchObject({ reading: 'ようか' })
    expect(word(250, '残暑見舞い')).toMatchObject({ reading: 'ざんしょみまい' })
  })
  it('day 251: お盆 flower prices up at the 市\'s 花屋; 菊 about 二割 dearer after the 猛暑 and dry weather; cut the stems, change the water', () => {
    const { headline, text } = item(251).src
    expect(headline).toBe('お盆の花、値上がり')
    expect(text).toContain('お盆に飾る菊などの花の値段が上がっています')
    expect(text).toContain('七月からの猛暑と雨の少ない天気のため、花が大きく育たず')
    expect(text).toContain('去年の同じ時期より二割ほど高くなっています')
    expect(text).toContain('茎を少し切ってから、水を毎日かえてください')
    expect(text).not.toMatch(/円|仏壇|墓/u)
    expect(word(251, '二割')).toMatchObject({ reading: 'にわり' })
  })
  it('day 252: 立秋 today (Sun 8 Aug) but 猛暑日 again; the お盆 week hot (about 三十五度); afternoon thunder showers; 帰省 advice', () => {
    const { headline, text } = item(252).src
    expect(headline).toBe('立秋、暑さは続く')
    expect(text).toContain('きょうは立秋で、暦の上では秋になりました')
    expect(text).toContain('午後には三十五度を超える猛暑日になる見込みです')
    expect(text).toContain('お盆の週も晴れて暑い日が続き、最高気温が三十五度前後の日が多くなりそうです')
    expect(text).toContain('雷をともなう強い雨になるところもある')
    expect(text).not.toMatch(/台風/u)
    expect(reading(252)).toContain('りっしゅう')
  })
})
