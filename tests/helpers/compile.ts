import { readFileSync } from 'node:fs'
import jmdict from '../fixtures/jmdict-mini.json'
import kanjidic from '../fixtures/kanjidic-mini.json'
import { buildDictIndex, type DictIndex, type JmdictJson, type KanjidicJson } from '../../src/lang/dict'
import { getTokenizer } from '../../src/lang/tokenizer'
import { compileQuest, type CompileCtx, type CompileResult } from '../../src/content/compiler'
import { parseTatoebaTsv } from '../../src/content/issues'
import { parseCharactersYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import type { CompiledQuest } from '../../src/content/compiled'

export const FIXTURE_CHARACTERS = parseCharactersYaml(`
characters:
  sato: { name: 佐藤さん }
  tanaka: { name: 田中先輩, reading: たなかせんぱい }
  yamamoto: { name: 山本部長, reading: やまもとぶちょう }
partner:
  male: { name: ハルト }
  female: { name: ユイ }
`)

let ctx: Promise<CompileCtx> | undefined

/** Real tokenizer + the fixture dict + the mini tatoeba TSV. */
export function fixtureCtx(): Promise<CompileCtx> {
  ctx ??= getTokenizer().then((tokenizer) => ({
    tokenizer,
    dict: buildDictIndex(jmdict as JmdictJson, kanjidic as KanjidicJson),
    tatoeba: parseTatoebaTsv(readFileSync('tests/fixtures/jpn_sentences-mini.tsv', 'utf8')),
    grammarIds: new Set(['g-masen-ka']),
    characters: FIXTURE_CHARACTERS,
  }))
  return ctx
}

export const readFixture = (name: string): string => readFileSync(`tests/fixtures/quests/${name}.yaml`, 'utf8')

export async function compileFixtureResult(yaml: string, profile: Profile = 'f-m', override: Partial<CompileCtx> = {}): Promise<CompileResult> {
  return compileQuest(parseQuestYaml(yaml), { ...(await fixtureCtx()), ...override }, profile)
}

/** The fixture dict without the given JMdict entry ids. */
export function fixtureDictWithout(...ids: string[]): DictIndex {
  const words = (jmdict as JmdictJson).words.filter((w) => !ids.includes(w.id))
  return buildDictIndex({ words }, kanjidic as KanjidicJson)
}

export async function compileFixture(yaml: string, profile: Profile = 'f-m'): Promise<CompiledQuest> {
  return (await compileFixtureResult(yaml, profile)).quest
}
