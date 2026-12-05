// npm run content: compile content/ → public/content/. Exits 1 on any error.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { buildContent, loadVaultForBuild, report } from './lib/pipeline'

const OUT = 'public/content'

function write(path: string, data: unknown): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(data))
}

const build = await buildContent(undefined, undefined, loadVaultForBuild())
if (report(build.issues)) process.exit(1)

rmSync(OUT, { recursive: true, force: true })
for (const q of build.quests) {
  for (const [profile, { quest, dict }] of q.byProfile) write(join(OUT, 'quests', q.src.id, `${profile}.json`), { quest, dict })
}
for (const day of build.days) write(join(OUT, 'days', `day${day.day}.json`), day)
write(join(OUT, 'grammar.json'), build.grammar)
write(join(OUT, 'grammar-dict.json'), build.grammarDict)
write(join(OUT, 'characters.json'), build.characters)
write(join(OUT, 'places.json'), build.places)
write(join(OUT, 'vault-links.json'), build.vaultLinks)
console.log(`wrote ${build.quests.length} quest(s), ${build.days.length} day(s), ${Object.keys(build.grammar).length} grammar note(s) to ${OUT}/`)
