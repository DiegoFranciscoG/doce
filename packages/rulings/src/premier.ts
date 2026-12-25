import type { CallKind, OfficialRuling } from './types.ts'

const KIND: Record<string, CallKind> = {
  PG: 'penaltyGiven',
  PN: 'penaltyNotGiven',
  RG: 'redGiven',
  RN: 'redNotGiven',
  SY: 'secondYellow',
  GG: 'goalGiven',
  GD: 'goalDisallowed',
}

const BASE = 'https://resources.premierleague.pulselive.com/premierleague/document/2026/'
/** The table each round was read from. */
export const SOURCES: Record<string, string> = {
  '1': `${BASE}09/01/8dccf360-66f1-48c8-a8ea-d24e2f5ed3ae/2026-27-KMI-Panel-Matchweek-1.pdf`,
  '2': `${BASE}09/08/fb9baf79-2494-4e7a-b413-cdb8afb950ae/2026-27-KMI-Match-Round-2-decisions.pdf`,
  '3': `${BASE}09/15/97cb02ab-c91e-47b9-b425-a498cae9146c/2026-27-KMI-Match-Round-3-decisions.pdf`,
  '4': `${BASE}09/22/0df3c19a-ca6e-43f8-a9b3-7c26afb5ee0b/2026-27-KMI-Panel-Match-Round-4-decisions.pdf`,
  '5': `${BASE}09/30/04796440-8d98-4d21-bd03-c57c8be43ae7/2026-27-KMI-Match-Round-5-decisions-a.pdf`,
  '6': `${BASE}10/19/02e24efa-f88b-4400-83ad-b3dbdfa30004/2026-27-KMI-Match-Round-6-decisions.pdf`,
  '7': `${BASE}10/27/21fd5fed-34a0-44b2-b0f1-4e09d1ab937a/2026-27-KMI-Match-Round-7.pdf`,
  '8': `${BASE}11/03/e73d1770-d562-4fdb-83f3-23fb576a2932/2026-27-KMI-Match-Round-8-decisions.pdf`,
  '9': `${BASE}11/10/1512901c-6615-403d-8d14-ed9e8395f30a/2026-27-KMI-Match-Round-9-decisions.pdf`,
  '10': `${BASE}11/17/a6cde028-29a2-4c50-8a3e-f1f9f7be4018/2026-27-KMI-Match-Round-10-decisions.pdf`,
  '11': `${BASE}12/02/a3aa253b-8ae9-425f-add4-0facf52d81a9/2026-27-KMI-Match-Round-11.pdf`,
  '12': `${BASE}12/08/0b957c17-64db-4e54-881f-204fd666df4b/2026-27-KMI-Match-Round-12-decisions.pdf`,
  '13': `${BASE}12/11/ccd41487-f67d-4ab3-b5ce-efb5f614ace8/2026-27-KMI-Match-Round-13.pdf`,
  '14': `${BASE}12/15/08587414-619d-44af-8ab3-bc1836256910/2026-27-KMI-Panel-Match-Round-14-decisions.pdf`,
  '15': `${BASE}12/22/8d3787ed-ed83-4c7a-b73f-d082127780c3/KMI-Panel-Match-Round-15-decisions.pdf`,
}

/** Reads the table of the Premier League's Key Match Incidents panel, one incident per line. */
export function parsePremier(text: string, season = '2026-27'): OfficialRuling[] {
  return text
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line, i) => {
      const f = line.split('|')
      if (f.length !== 15) throw new SyntaxError(`Line ${i + 1} has ${f.length} fields, expected 15`)
      const [round, home, away, minute, kind, about, offender, opponent, right, wrong, over, vRight, vWrong, facts, why] = f as string[] & { length: 15 }
      const call = KIND[kind!]
      const source = SOURCES[round!]
      if (!call) throw new SyntaxError(`Line ${i + 1}: unknown call "${kind}"`)
      if (!source) throw new SyntaxError(`Line ${i + 1}: round ${round} has no source`)
      const onField = { right: Number(right), wrong: Number(wrong) }
      if (onField.right + onField.wrong !== 5) throw new SyntaxError(`Line ${i + 1}: the panel has five members`)
      return {
        id: `pl-${season}-${round}-${home}-${away}-${minute}-${about}-${kind}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        body: 'premier-kmi',
        competition: 'ENG1',
        season,
        round: round!,
        home: home!,
        away: away!,
        minute: minute!,
        call,
        about: about!,
        offender: offender || null,
        opponent: opponent || null,
        onField,
        overturned: over === 'S',
        afterVar: vRight === '' ? null : { right: Number(vRight), wrong: Number(vWrong) },
        facts: facts ? facts.split(',') : [],
        why: why!,
        source,
      }
    })
}
