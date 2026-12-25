import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from '../src/app.ts'

const res = await app.request('/v1/openapi.json', {}, {} as never)
writeFileSync(join(import.meta.dirname, '../../../docs/openapi.json'), `${JSON.stringify(await res.json(), null, 2)}\n`)
