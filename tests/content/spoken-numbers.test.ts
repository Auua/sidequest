import { beforeAll, describe, expect, it } from 'vitest'
import { matchAnswer } from '../../src/lang/normalize'
import { compileFixture, fixtureCtx, readFixture } from '../helpers/compile'

const valid = readFixture('valid')

beforeAll(async () => {
  await fixtureCtx()
}, 60000)

/** Compiles `raw` as an accepted answer (real kuromoji, real compiler) and returns a matcher against it. */
async function typed(raw: string, readings = ''): Promise<(input: string) => boolean> {
  let yaml = valid.replace('    next: pick\n', `    next: pick\n    branches:\n      - { accept: [${raw}], next: done }\n`)
  if (readings) yaml = yaml.replace('review: unreviewed\n', `review: unreviewed\nreadings: { ${readings} }\n`)
  const bag = (await compileFixture(yaml)).nodes.bag
  if (bag?.type !== 'input') throw new Error('bag is not an input')
  const accept = bag.branches?.[0]?.accept
  if (!accept) throw new Error('no branch')
  return (input) => matchAnswer(input, accept)
}

describe('typed number answers: counter sound changes', () => {
  const ok: [string, string[], string[]][] = [
    ['4時', ['よじ', 'よ時', '4時', '4じ'], ['よんじ', 'しじ']],
    ['7時', ['しちじ', 'ななじ'], ['しちじゅうじ']],
    ['9時', ['くじ'], ['きゅうじ']],
    ['3本', ['さんぼん', 'さん本', '3ぼん'], ['さんほん', 'さんぽん']],
    ['1本', ['いっぽん', 'いっ本'], ['いちほん', 'いちぽん']],
    ['13本', ['じゅうさんぼん'], ['じゅうさんほん']],
    ['100本', ['ひゃっぽん'], ['ひゃくほん']],
    ['1000本', ['せんぼん'], ['せんほん']],
    ['3分', ['さんぷん'], ['さんふん']],
    ['10分', ['じゅっぷん'], ['じゅうふん']],
    ['1日', ['ついたち', 'いちにち'], ['いちび']],
    ['14日', ['じゅうよっか'], ['じゅうよんにち']],
    ['4人', ['よにん'], ['よんにん']],
    ['1人', ['ひとり'], ['いちにん']],
    ['20歳', ['はたち', 'にじゅっさい'], ['にじゅうさい']],
    ['6回', ['ろっかい'], ['ろくかい']],
    ['3階', ['さんがい'], ['さんかい']],
    ['4月', ['しがつ'], ['よんがつ', 'よがつ']],
  ]
  for (const [raw, yes, no] of ok) {
    it(raw, async () => {
      const m = await typed(raw)
      for (const y of yes) expect(m(y), y).toBe(true)
      for (const n of no) expect(m(n), n).toBe(false)
    })
  }

  it('430円 accepts kana numbers and mixed forms, not wrong numbers', async () => {
    const m = await typed('430円')
    for (const y of ['430円', '430えん', 'よんひゃくさんじゅう円', 'よんひゃくさんじゅうえん']) expect(m(y), y).toBe(true)
    expect(m('よんひゃく円')).toBe(false)
  })

  it('emits no spoken form for a number whose sound change is not covered', async () => {
    const m = await typed('300本')
    expect(m('さんびゃっぽん')).toBe(false) // not covered: nothing rather than a guess
    expect(m('300本')).toBe(true)
  })
})

describe('numbers merged with their counter by readings:', () => {
  it('2枚 accepts 2まい and にまい', async () => {
    const m = await typed('大人2枚お願いします', '2枚: にまい')
    for (const y of ['大人2枚お願いします', '大人2まいお願いします', '大人にまいお願いします']) expect(m(y), y).toBe(true)
    expect(m('大人3まいお願いします')).toBe(false)
  })
  it('430円 accepts 430えん and the spelled-out form', async () => {
    const m = await typed('430円', '430円: よんひゃくさんじゅうえん')
    for (const y of ['430円', '430えん', 'よんひゃくさんじゅうえん']) expect(m(y), y).toBe(true)
    expect(m('440えん')).toBe(false)
  })
  it('10時 accepts 10じ', async () => {
    const m = await typed('10時', '10時: じゅうじ')
    for (const y of ['10時', '10じ', 'じゅうじ']) expect(m(y), y).toBe(true)
    expect(m('11じ')).toBe(false)
  })
  it('８時半 accepts 8じはん and はちじはん, not 9じはん', async () => {
    const m = await typed('８時半です', '８時半: はちじはん')
    for (const y of ['８時半です', '8じはんです', 'はちじはんです', '8時半です']) expect(m(y), y).toBe(true)
    expect(m('9じはんです')).toBe(false)
  })
  it('4時半 accepts よじはん and 4じはん', async () => {
    const m = await typed('4時半', '4時半: よじはん')
    for (const y of ['よじはん', '4じはん']) expect(m(y), y).toBe(true)
    expect(m('よんじはん')).toBe(false)
  })
})

describe('１１時半 merged by readings:', () => {
  it('accepts 11じはん, not 12じはん', async () => {
    const m = await typed('１１時半に出ます', '１１時半: じゅういちじはん')
    for (const y of ['11じはんに出ます', 'じゅういちじはんにでます']) expect(m(y), y).toBe(true)
    expect(m('12じはんに出ます')).toBe(false)
  })
})

describe('merged numbers whose reading the rule does not produce stay unsplit', () => {
  const cases: [string, string, string[], string[]][] = [
    ['2月', 'ふたつき', ['2月', 'ふたつき'], ['にがつ', '2がつ']],
    ['1月', 'ひとつき', ['1月', 'ひとつき'], ['いちがつ', '1がつ']],
    ['1日', 'ついたち', ['1日', 'ついたち'], ['1にち', 'いちにち']],
    ['20日', 'はつか', ['20日', 'はつか'], ['にじゅうにち', '20にち']],
  ]
  for (const [raw, reading, yes, no] of cases) {
    it(`${raw}: ${reading}`, async () => {
      const m = await typed(raw, `${raw}: ${reading}`)
      for (const y of yes) expect(m(y), y).toBe(true)
      for (const n of no) expect(m(n), n).toBe(false)
    })
  }
  it('20歳: はたち accepts only readings of 20歳', async () => {
    const m = await typed('20歳', '20歳: はたち')
    for (const y of ['20歳', 'はたち']) expect(m(y), y).toBe(true)
    expect(m('20ごう')).toBe(false)
  })
})

describe('mixed digit and 万 numbers', () => {
  it('三万円 takes 3万円, ３万円 and 30000円, not 3円', async () => {
    const m = await typed('三万円')
    for (const y of ['三万円', '3万円', '３万円', '30000円', '3万えん', 'さんまんえん']) expect(m(y), y).toBe(true)
    for (const n of ['3円', '30万円', '31万円', '3000円']) expect(m(n), n).toBe(false)
  })

  it('二万五千円 takes 2万5千円, 2万5000円 and 25000円', async () => {
    const m = await typed('二万五千円')
    for (const y of ['2万5千円', '２万５千円', '2万5000円', '25000円']) expect(m(y), y).toBe(true)
    for (const n of ['2万5円', '2万円', '25千円']) expect(m(n), n).toBe(false)
  })

  it('combines with the rest of a sentence', async () => {
    const m = await typed('三万円を包みます')
    expect(m('3万円をつつみます')).toBe(true)
  })

  it('an accept written 3万円 does not take 310000円 or 31万円', async () => {
    const m = await typed('3万円')
    expect(m('3万円')).toBe(true)
    for (const n of ['310000円', '31万円', '1万円']) expect(m(n), n).toBe(false)
  })
})

describe('a typed time with a colon', () => {
  const ok: [string, string[], string[]][] = [
    ['八時半です', ['8:30です', '８：３０です', '8：30です'], ['9:30です', '8:00です', '18:30です']],
    ['八時三十分の電車', ['8:30の電車'], ['8:13の電車']],
    ['8時30分', ['8:30', '08:30'], ['8:03']],
    ['八時五分', ['8:05'], ['8:50']],
    ['十時', ['10:00'], ['1:00', '10:10']],
    ['九時から十時半まで', ['9:00から10:30まで'], ['9:30から10:00まで']],
  ]
  for (const [raw, yes, no] of ok) {
    it(raw, async () => {
      const m = await typed(raw)
      for (const y of yes) expect(m(y), y).toBe(true)
      for (const n of no) expect(m(n), n).toBe(false)
    })
  }
  it('matches a pinned time', async () => {
    const m = await typed('八時半', '八時半: はちじはん')
    for (const y of ['8:30', '８：３０']) expect(m(y), y).toBe(true)
  })
})

describe('〜個入りください typed in kana', () => {
  it('matches an accept written 個入り, without を', async () => {
    const m = await typed('六個入りください')
    for (const y of ['ろっこいりください', '6個いりください', '六こいりください', '六個入りください']) expect(m(y), y).toBe(true)
    expect(m('じゅっこいりください')).toBe(false)
  })
  it('still reads 入り as entering elsewhere', async () => {
    const m = await typed('お入りください')
    expect(m('おはいりください')).toBe(true)
  })
})

describe('十分の with no hour before it, typed', () => {
  it('takes ten minutes in kana and digits, not じゅうぶん', async () => {
    const m = await typed('十分の休憩')
    for (const y of ['じゅっぷんのきゅうけい', '10分の休憩']) expect(m(y), y).toBe(true)
    expect(m('じゅうぶんのきゅうけい')).toBe(false)
  })
})

describe('digits before 分の, typed', () => {
  it('takes じゅっぷん and ごふん', async () => {
    const ten = await typed('10分の休憩')
    for (const y of ['じゅっぷんのきゅうけい', '10分の休憩']) expect(ten(y), y).toBe(true)
    expect(ten('じゅうぶんのきゅうけい')).toBe(false)
    const five = await typed('5分の遅れ')
    for (const y of ['ごふんのおくれ', '5分の遅れ']) expect(five(y), y).toBe(true)
    expect(five('ごぶんのおくれ')).toBe(false)
  })
})

describe('a typed digit with a kana counter that changes sound', () => {
  it('takes 6こ and 10こ for 個入り, ６こ too', async () => {
    const six = await typed('六個入りください')
    for (const y of ['6こいりください', '６こいりください', '6こ入りください']) expect(six(y), y).toBe(true)
    for (const n of ['10こいりください', '8こいりください']) expect(six(n), n).toBe(false)
    const ten = await typed('十個入りを二つ')
    for (const y of ['10こいりを二つ', '１０こいりをふたつ']) expect(ten(y), y).toBe(true)
    expect(ten('6こいりを二つ')).toBe(false)
  })
  it('does the same for another counter', async () => {
    const m = await typed('一本ください')
    expect(m('1ぽんください')).toBe(true)
    expect(m('2ほんください')).toBe(false)
  })
})

describe('〜点 typed in digits', () => {
  it('takes 84点 for 八十四点, pinned or not', async () => {
    for (const readings of ['', '八十四点: はちじゅうよんてん']) {
      const m = await typed('八十四点です', readings)
      for (const y of ['84点です', '８４点です', '84てんです', 'はちじゅうよん点です', 'はちじゅうよんてんです', '八十四点です']) expect(m(y), y).toBe(true)
      for (const n of ['48点です', '84です']) expect(m(n), n).toBe(false)
    }
  })
  it('changes the sound after 1, 8 and 10', async () => {
    const ok: [string, string][] = [['1点', 'いってん'], ['8点', 'はってん'], ['10点', 'じゅってん'], ['200点', 'にひゃくてん']]
    for (const [raw, kana] of ok) expect((await typed(raw))(kana), raw).toBe(true)
    expect((await typed('1点'))('いちてん')).toBe(false)
  })
})

describe('digits before 分 with no の, typed', () => {
  it('takes じゅっぷん', async () => {
    const m = await typed('10分で着きます')
    for (const y of ['じゅっぷんでつきます', '10分で着きます', '10ぷんでつきます']) expect(m(y), y).toBe(true)
    expect(m('じゅうふんでつきます')).toBe(false)
  })
})

describe('五分の, typed', () => {
  it('takes ごふんの and 5分の, not ごぶんの', async () => {
    const m = await typed('五分の遅れ')
    for (const y of ['ごふんのおくれ', '5分の遅れ', '五分の遅れ']) expect(m(y), y).toBe(true)
    expect(m('ごぶんのおくれ')).toBe(false)
  })
  it('keeps the fraction 五分の一', async () => {
    const m = await typed('五分の一')
    expect(m('ごぶんのいち')).toBe(true)
    expect(m('ごふんのいち')).toBe(false)
  })
})
