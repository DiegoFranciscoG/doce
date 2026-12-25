import { readFileSync } from 'node:fs'
import { callWasRight, check, interviewAll, parsePremier } from './index.ts'

const all = parsePremier(readFileSync(new URL('../data/premier-2026-27.psv', import.meta.url), 'utf8'))
const results = all.map(check)
const usable = results.filter((r) => r.agrees !== null)
const agree = usable.filter((r) => r.agrees)
const wrongCalls = usable.filter((r) => !callWasRight(r.ruling))

console.log(`incidents ${all.length}, with facts ${usable.length}`)
console.log(`referee right on the pitch ${all.filter(callWasRight).length} of ${all.length}`)
console.log(`same as the panel ${agree.length} of ${usable.length}`)
console.log(`referee errors found ${wrongCalls.filter((r) => r.agrees).length} of ${wrongCalls.length}`)
for (const r of usable.filter((x) => !x.agrees)) {
  const { round, home, away, minute, call, facts, onField, why } = r.ruling
  console.log(` differs: ${round} ${home}-${away} ${minute} ${call} panel ${onField.right}:${onField.wrong} us ${r.right!.toFixed(2)} [${facts}] ${why}`)
}
for (const most of [0, 1, 2, 3, 4]) {
  const r = interviewAll(all, most)
  console.log(`place, kind of play and up to ${most} more answers: ${r.agree} of ${r.total} (${r.questions.toFixed(1)} more on average)`)
}
