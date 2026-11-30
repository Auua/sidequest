// npm run vocab-report: per-day carry-over of taught words and grammar, plus vault coverage when VAULT_DIR is set.
import { buildContent, loadVaultForBuild } from './lib/pipeline'
import { carryOver, vaultCoverage } from './lib/report'

const vault = loadVaultForBuild()
const build = await buildContent(undefined, undefined, vault)

for (const d of carryOver(build)) {
  console.log(`day${d.day}: ${d.carried.length}/${d.teach.length} carried (${Math.round(d.ratio * 100)}%)`)
}
if (vault) {
  const cov = vaultCoverage(build, vault)
  console.log('\nvault grammar used by quests:')
  for (const l of cov.linked) console.log(`  ${l.ja}: ${l.quests.join(', ') || '(no quest)'}`)
  console.log('\nshaky/learning vault grammar no quest uses:')
  for (const u of cov.uncoveredWeak) console.log(`  ${u.ja} · ${u.status}`)
}
