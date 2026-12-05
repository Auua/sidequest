// npm run validate: compile everything without writing, print issues and the teach summary per quest.
import { buildContent, loadVaultForBuild, report } from './lib/pipeline'

const build = await buildContent(undefined, undefined, loadVaultForBuild())
for (const q of build.quests) {
  const ids = new Set([...q.byProfile.values()].flatMap((r) => Object.values(r.quest.nodes).flatMap((n) => ('teachIds' in n ? n.teachIds : []))))
  const words = [...ids].filter((i) => i.startsWith('word:')).map((i) => i.slice(5))
  const grammar = [...ids].filter((i) => i.startsWith('grammar:')).map((i) => i.slice(8))
  console.log(`${q.src.id} (${q.src.review}, ${q.src.profiles.join(',')}): ${words.length} word(s) [${words.join(', ')}], ${grammar.length} grammar [${grammar.join(', ')}]`)
  const known = new Set([...q.byProfile.values()].flatMap((r) => r.quest.vaultKnown))
  const knownTeach = words.filter((w) => known.has(w))
  if (knownTeach.length) console.log(`  vault-known teach words: [${knownTeach.join(', ')}]`)
}
for (const n of build.news) console.log(`${n.result.news.id} (${n.src.review}): ${n.result.news.sentences.length} sentence(s)`)
console.log(`${build.quests.length} quest(s), ${build.news.length} news item(s), ${build.days.length} day(s), ${Object.keys(build.grammar).length} grammar note(s)`)
if (report(build.issues)) process.exit(1)
