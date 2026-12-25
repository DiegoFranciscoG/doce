import { FACTS, GUIDANCE, evaluate, nextQuestion, REFERENCES, review, type Belief, type Call, type FactName, type GuidanceId } from '@doce/laws'
import { ASKABLE, callWasRight, similar, type RulingsFile } from '@doce/rulings'
import type { z } from '@hono/zod-openapi'
import type { Verdict } from './schemas.ts'

/** Applies the Laws to the facts that are settled and fills the rest with how often they happen in official rulings. */
export function judge(facts: Partial<Record<FactName, string>>, call: Call | null, guidance: GuidanceId, file: RulingsFile): z.infer<typeof Verdict> {
  const settled = Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, { [v as string]: 1 }])) as Belief
  const belief: Belief = { ...file.prior, ...settled }
  const verdict = evaluate(belief, GUIDANCE[guidance])
  const open = (['place', ...ASKABLE] as FactName[]).filter((n) => facts[n] === undefined)
  const next = nextQuestion(verdict, open)
  const hasCall = call !== null && (call.restart !== undefined || call.card !== undefined)
  return {
    options: verdict.options.filter((o) => o.probability >= 0.01).map((o) => ({ ...o, references: o.references.map((r) => REFERENCES[r]) })),
    doubt: verdict.doubt,
    question: next ? { fact: next.fact, values: [...FACTS[next.fact]] } : null,
    review: hasCall ? review(verdict, call) : null,
    similar: similar(file.rulings, belief).map(({ ruling: r, likeness }) => ({
      round: r.round,
      home: r.home,
      away: r.away,
      minute: r.minute,
      call: r.call,
      refereeWasRight: callWasRight(r),
      votes: `${r.onField.right}-${r.onField.wrong}`,
      why: r.why,
      source: r.source,
      likeness,
    })),
  }
}
