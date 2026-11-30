// npm run vocab-report: per-day carry-over of taught words and grammar, plus vault coverage when VAULT_DIR is set.
import { buildContent, loadVaultForBuild } from './lib/pipeline'
import { carryOver, vaultCoverage } from './lib/report'

const vault = loadVaultForBuild()
const build = await buildContent(undefined, undefined, vault)

const label = (id: string) => id.replace(/^(word|grammar):/, '')
carryOver(build).forEach((d, i) => {
  if (!d.teach.length) console.log(`day${d.day}: no teach words`)
  else if (i === 0) console.log(`day${d.day}: ${d.teach.length} taught (first day)`)
  else {
    console.log(`day${d.day}: ${d.carried.length}/${d.teach.length} carried (${Math.round(d.ratio * 100)}%)`)
    const missing = d.teach.filter((id) => !d.carried.includes(id))
    if (missing.length) console.log(`  not carried: ${missing.map(label).join(', ')}`)
  }
})
if (vault) {
  const cov = vaultCoverage(build, vault)
  console.log('\nvault grammar used by quests:')
  for (const l of cov.linked) console.log(`  ${l.ja}: ${l.quests.join(', ') || '(no quest)'}`)
  console.log('\nshaky/learning vault grammar no quest uses:')
  for (const u of cov.uncoveredWeak) console.log(`  ${u.ja} · ${u.status}`)
}
