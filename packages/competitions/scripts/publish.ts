/** Leaves what the daily job read in the branch "datos", as a single commit so that the repository does not grow every day. */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Competition } from '../src/index.ts'

const root = join(import.meta.dirname, '../../..')
const folder = mkdtempSync(join(tmpdir(), 'datos-'))
const git = (args: string[], cwd = folder) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()

const list = JSON.parse(readFileSync(join(root, 'packages/competitions/data/competitions.json'), 'utf8')) as Competition[]
const newest = list.map((c) => c.sourceDate).sort().at(-1)!

git(['worktree', 'add', '--quiet', '--detach', folder, 'HEAD'], root)
try {
  git(['checkout', '--quiet', '--orphan', 'datos-nuevo'])
  git(['rm', '-rfq', '.'])
  cpSync(join(root, 'packages/competitions/data'), folder, { recursive: true })
  cpSync(join(root, 'packages/rulings/data/rulings.json'), join(folder, 'rulings.json'))
  writeFileSync(
    join(folder, 'README.md'),
    `# Datos de doce\n\nEsta rama la escribe sola la tarea «Datos del día». No se edita a mano.\n\n- \`competitions.json\` y \`fixtures/\`: ${list.length} competiciones de [openfootball](https://github.com/openfootball), dominio público. El cambio más reciente allá es del ${newest}.\n- \`rulings.json\`: resumen propio de los fallos del panel de jugadas clave de la Premier League, con el enlace a cada documento.\n`,
  )
  git(['add', '-A'])
  const before = (() => {
    try {
      return git(['rev-parse', '--verify', '--quiet', 'origin/datos^{tree}'], root)
    } catch {
      return ''
    }
  })()
  if (git(['write-tree']) === before) console.log('Nothing changed since yesterday')
  else {
    const who = ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com']
    git([...who, 'commit', '--quiet', '-m', `Datos al ${new Date().toISOString().slice(0, 10)}`])
    git(['push', '--quiet', '--force', 'origin', 'HEAD:refs/heads/datos'])
    console.log(`Published ${list.length} competitions`)
  }
} finally {
  git(['worktree', 'remove', '--force', folder], root)
  rmSync(folder, { recursive: true, force: true })
  try {
    git(['branch', '-D', 'datos-nuevo'], root)
  } catch {
    // It only exists when something was committed.
  }
}
