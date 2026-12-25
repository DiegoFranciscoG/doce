import { app } from './app.ts'
import type { Env } from './env.ts'
import { clean } from './shares.ts'

export default {
  fetch: app.fetch,
  async scheduled(_event, env) {
    await clean(env.DB)
  },
} satisfies ExportedHandler<Env>
