import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildContent } from '../../scripts/lib/pipeline'
import { fixtureCtx } from '../helpers/compile'

function tempContent(): string {
  const root = mkdtempSync(join(tmpdir(), 'sq-content-'))
  writeFileSync(join(root, 'characters.yaml'), 'characters: {}\npartner:\n  male: { name: ハルト }\n  female: { name: ユイ }\n')
  mkdirSync(join(root, 'grammar'))
  writeFileSync(
    join(root, 'grammar', 'g-tai.yaml'),
    'id: g-tai\ntitle: 〜たい\npattern: 〜たい\nja: したいことです。\nen: want to\nexamples:\n  - { ja: 袋を利用します。, en: I use a bag. }\n',
  )
  return root
}

describe('content pipeline', () => {
  it('emits the dictionary entries used by grammar examples', async () => {
    const build = await buildContent(tempContent(), async (grammarIds, characters) => ({ ...(await fixtureCtx()), grammarIds, characters }))
    expect(build.issues).toEqual([])
    const ex = build.grammar['g-tai']?.exampleTexts[0]
    const ids = (ex?.tokens ?? []).flatMap((t) => (t.dictId ? [t.dictId] : []))
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) expect(build.grammarDict[id]?.id).toBe(id)
    expect(Object.values(build.grammarDict).some((e) => e.kana.includes('ふくろ'))).toBe(true)
  })
})
