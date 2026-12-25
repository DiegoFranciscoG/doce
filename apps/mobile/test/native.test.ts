import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const modules = join(import.meta.dirname, '../../../node_modules')
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>

/** Enough for the ranges Expo writes: an exact version, ~1.2.3 or ^1.2.3. */
function fits(version: string, range: string): boolean {
  const [major, minor, patch] = version.split('.').map(Number.parseFloat) as [number, number, number]
  const [a, b, c] = range.replace(/^[~^]/, '').split('.').map(Number.parseFloat) as [number, number, number]
  if (range.startsWith('^')) return major === a && (minor > b || (minor === b && patch >= c))
  if (range.startsWith('~')) return major === a && minor === b && patch >= c
  return major === a && minor === b && patch === c
}

describe('native libraries', () => {
  // A newer one passes every other check, because the web never compiles it, and only breaks the Android and iPhone builds.
  it('are the ones this version of Expo was built for', () => {
    const wanted = Object.entries(read(join(modules, 'expo/bundledNativeModules.json')) as Record<string, string>)
    const wrong = wanted.flatMap(([name, range]) => {
      const file = join(modules, name, 'package.json')
      if (!existsSync(file)) return []
      const version = String(read(file)['version'])
      return fits(version, range) ? [] : [`${name} ${version}, Expo wants ${range}`]
    })
    expect(wanted.length).toBeGreaterThan(50)
    expect(wrong).toEqual([])
  })

  it('have a single copy, because two would clash inside the app', () => {
    const twice = ['react', 'react-native', 'react-native-gesture-handler', 'react-native-reanimated', 'react-native-screens', 'react-native-worklets']
    expect(twice.filter((n) => existsSync(join(import.meta.dirname, '../node_modules', n)))).toEqual([])
  })
})
