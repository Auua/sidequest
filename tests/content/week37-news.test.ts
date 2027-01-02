// The week 37 news items (content/news/day253.yaml … day259.yaml) and day files, compiled with the real dictionary.
// Days 253–256 are the town's news (the unnamed 市); days 257–259 are the 実家's home-region news while the player is
// there (the same news screen; only 県内 and 各地, no town named). The お盆 帰省ラッシュ from 山の日 (Wed 11 Aug; peak
// Fri 13; expressway jams 十三日 and 十四日; book 指定席 early), 夕立 this afternoon (thunder: go inside, not under tall
// trees; a folding umbrella), 山の日 today (trails near the 市 busy from early morning; 三十五度 near; come down before
// the heat), 指定席 almost full on tomorrow's (Fri 13) 下り 新幹線 from morning to early afternoon (自由席 queues; no
// 駆け込み乗車), the 帰省ラッシュ at its peak today (県内 expressways over 二十キロ), お盆 花火大会 in towns across the 県
// tonight (from about 七時半; kept going by local people), and 終戦の日 (the eighty-second year; a minute's 黙とう at
// 正午; quiet, no politics, no numbers of the dead).
// Off the banned list: none of week 36's words are this week's topics (帰省, 夕立, 山の日, 花火, 終戦 are new).
// On it this week: the quests' 自動返信, 自由研究, 引き継ぎ, 紅葉, 初心者, ゼラニウム, 水ようかん, 栗, 和紙, 稲穂, とんぼ,
// 物置, メダカ, カエル, 網, バケツ, 線香, 縁側, 送り火, 取れたて, 焼きたて, 揚げたて, 直売, セミ, 蝉, 父方, 健太, 改札, 駐車場,
// 暑中見舞い, 写真 (羊羹, 手ぬぐい, 迎え火, 長靴, 田んぼ, おばあちゃん, 墓参り, 仏壇 were already on it).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [253, 254, 255, 256, 257, 258, 259]
const DATES: Record<number, [string, string, string]> = {
  253: ['2027-08-09', '月曜日', '二百五十三日目'],
  254: ['2027-08-10', '火曜日', '二百五十四日目'],
  255: ['2027-08-11', '水曜日', '二百五十五日目'],
  256: ['2027-08-12', '木曜日', '二百五十六日目'],
  257: ['2027-08-13', '金曜日', '二百五十七日目'],
  258: ['2027-08-14', '土曜日', '二百五十八日目'],
  259: ['2027-08-15', '日曜日', '二百五十九日目'],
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

describe.skipIf(!hasData)('week 37 news', () => {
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
  it.each([257, 258, 259])('day %i is home-region news: 県内 or 各地, never the 市', (day) => {
    const { headline, text } = item(day).src
    expect(headline + text).toMatch(/県内|各地/u)
    expect(headline + text).not.toContain('市')
  })
  it('names no shop, no person, no client, no railway company and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(
      /山口|藤井|葵|佐藤|中島|美和|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|本配属|梅酒|かき氷|和菓子屋|名刺|古紙|提案|見積|明細|ミニトマト|トマト|バジル|フィルター|本屋|ずんだ|かまぼこ|駅員|朝会|打ち合わせ|通路側|号車|基本情報|試験|仏壇|迎え火|冷やし|ラーメン|期末|休暇|あさがお|帯|東口|JR|林|切手|インターン|台湾|中国語|浴衣|着付け|下駄|草履|読書感想文|スーパー|桜|橋|シート|一万発|うな重|はなみずき|扇子|寄せ書き|発表|報連相|予約システム|デパート|お土産|長靴|田んぼ|おばあちゃん|手をつな|熱帯夜|タイマー|窓側|手順書|宅配便|過去問|課長|台中|ボタン|社会人|六十点|合格|日傘|手ぬぐい|焼き菓子|羊羹|金魚飴|ほこり|詰め込|冷蔵庫|墓参り|若葉台|残暑見舞いを書|水やり|自動返信|自由研究|引き継ぎ|紅葉|初心者|ゼラニウム|水ようかん|栗|和紙|稲穂|とんぼ|物置|メダカ|カエル|網|バケツ|線香|縁側|送り火|取れたて|焼きたて|揚げたて|直売|セミ|蝉|父方|健太|改札|駐車場|暑中見舞い|写真/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 253: the 帰省ラッシュ from 山の日 (Wed 11); 下り trains most crowded Fri 13; jams 十三日 and 十四日; tips', () => {
    const { headline, text } = item(253).src
    expect(headline).toBe('お盆の帰省ラッシュ、あさってから')
    expect(text).toContain('帰省ラッシュが、あさって十一日の「山の日」から始まります')
    expect(text).toContain('十一日から混み始め、十三日の金曜日に一番混雑する見込みです')
    expect(text).toContain('十三日と十四日には、長い渋滞が予想されています')
    expect(text).toContain('指定席をまだ取っていない人は早めに予約し')
    expect(word(253, '十一日')).toMatchObject({ reading: 'じゅういちにち', sense: 0 })
    expect(word(253, '十四日')).toMatchObject({ reading: 'じゅうよっか', sense: 0 })
    expect(word(253, '指定席')).toMatchObject({ reading: 'していせき' })
  })
  it('day 254: 夕立 this afternoon in the 市; thunder: go inside, not under tall trees; a folding umbrella', () => {
    const { headline, text } = item(254).src
    expect(headline).toBe('午後は夕立に注意')
    expect(text).toContain('市内でも急に空が暗くなり、激しい夕立になるおそれがあります')
    expect(text).toContain('雷をともなう強い雨が短い時間に降る見込みです')
    expect(text).toContain('雷の音が聞こえたら、すぐに建物の中や車の中に入ってください')
    expect(text).toContain('高い木のそばは雷が落ちやすく危ない')
    expect(text).toContain('折りたたみの傘を一本持っていく')
    expect(word(254, '木')).toMatchObject({ reading: 'き' })
    expect(word(254, '一本')).toMatchObject({ reading: 'いっぽん' })
  })
  it('day 255: 山の日 today (Wed 11, a national holiday); trails near the 市 busy early; heat advice; no hill named', () => {
    const { headline, text } = item(255).src
    expect(headline).toBe('山の日、朝の登山道ににぎわい')
    expect(text).toContain('きょう八月十一日は、国民の祝日の「山の日」です')
    expect(text).toContain('山に親しみ、山の恵みに感謝する日で、多くの会社が休みになっています')
    expect(text).toContain('市の近くの山では、朝早くから、涼しいうちに歩こうという家族連れやお年寄りで、登山道がにぎわっています')
    expect(text).toContain('暑くなる前に下山するようにしてください')
    expect(text).not.toMatch(/[一-龯ァ-ヶ]山[でのにはが]|秋|土手|河川敷/u)
    expect(word(255, '日中')).toMatchObject({ reading: 'にっちゅう', sense: 0 })
    expect(word(255, '登山道')).toMatchObject({ reading: 'とざんどう' })
    expect(word(255, '歩け')).toMatchObject({ reading: 'あるけ', base: '歩く' })
  })
  it('day 256: 指定席 almost full on tomorrow\'s (Fri 13) 下り 新幹線 until early afternoon; 自由席 queues; no 駆け込み乗車', () => {
    const { headline, text } = item(256).src
    expect(headline).toBe('あすの新幹線、指定席は満席に')
    expect(text).toContain('あす十三日は、朝から昼すぎまでの下りの新幹線の指定席が、ほとんど満席になりました')
    expect(text).toContain('指定席が少し残っているのは、夕方から夜の列車だけ')
    expect(text).toContain('座れない人も多くなりそうです')
    expect(text).toContain('駆け込み乗車はしないよう呼びかけています')
    expect(word(256, '駆け込み乗車')).toMatchObject({ reading: 'かけこみじょうしゃ' })
    expect(word(256, '座れ')).toMatchObject({ reading: 'すわれ', base: '座る' })
  })
  it('day 257: the 帰省ラッシュ at its peak today (Fri 13); standing in the 下り 新幹線; 県内 jams over 二十キロ; people met at 県内 stations', () => {
    const { headline, text } = item(257).src
    expect(headline).toBe('帰省ラッシュ、きょうピーク')
    expect(text).toContain('帰省ラッシュは、きょうピークを迎えています')
    expect(text).toContain('デッキや通路に立ったままの人も多くいます')
    expect(text).toContain('県内の高速道路でも、朝から下りで渋滞が続き、長いところでは二十キロを超えています')
    expect(text).toContain('県内の駅では、大きな荷物を持った家族連れを出迎える人たちの姿も見られます')
    expect(word(257, '迎え')).toMatchObject({ sense: 3 })
    expect(word(257, '会える')).toMatchObject({ reading: 'あえる', base: '会う' })
  })
  it('day 258: お盆 花火大会 in towns across the 県 tonight from about 七時半; kept going by local people; walk if near', () => {
    const { headline, text } = item(258).src
    expect(headline).toBe('お盆の花火、今夜各地で')
    expect(text).toContain('今夜、県内の各地で花火大会が開かれます')
    expect(text).toContain('夜七時半ごろから花火が打ち上げられる予定です')
    expect(text).toContain('地元の人たちが少しずつお金を出し合って、何十年も続けてきたもの')
    expect(text).toContain('近い人はできるだけ歩いて行くようにしてください')
    expect(text).not.toMatch(/発|円/u)
    expect(word(258, '花火大会')).toMatchObject({ reading: 'はなびたいかい' })
    expect(word(258, '打ち上げ')).toMatchObject({ dictId: '1408700', sense: 0 })
  })
  it('day 259: 終戦の日 (Sun 15 Aug), the eighty-second year; a minute\'s 黙とう at 正午; quiet: no politics, no numbers of the dead', () => {
    const { headline, text } = item(259).src
    expect(headline).toBe('終戦の日、正午に黙とう')
    expect(text).toContain('きょう八月十五日は、終戦の日です')
    expect(text).toContain('戦争が終わってから、八十二年になります')
    expect(text).toContain('正午には、各地で、戦争で亡くなった人たちを思って、一分間の黙とうがささげられます')
    expect(text).toContain('お年寄りから当時の話を聞く会が開かれました')
    expect(text).not.toMatch(/万人|[0-9０-９]+人|政府|首相|総理|大臣|平和|責任|反対|式典/u)
    expect(word(259, '一分間')).toMatchObject({ reading: 'いっぷんかん' })
    expect(word(259, '黙とう')).toMatchObject({ reading: 'もくとう', dictId: '1535010' })
  })
})
