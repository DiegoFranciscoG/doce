/**
 * onnxruntime-react-native 1.24.3 is the newest there is, and it was written for an older React Native, an older Gradle
 * and a download page that Microsoft closed. This makes it build again when `expo prebuild` creates each project.
 */
const { withDangerousMod, withProjectBuildGradle } = require('expo/config-plugins')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { dirname, join } = require('node:path')

const VERSION = '1.24.3'
const PACKAGE = {
  url: `https://api.nuget.org/v3-flatcontainer/microsoft.ml.onnxruntime/${VERSION}/microsoft.ml.onnxruntime.${VERSION}.nupkg`,
  sha256: 'e4ab3b236c1b803e1e7167fe9a75caa1b82a2fd4ae82abbd130937c07517bcdb',
}

const library = () => dirname(require.resolve('onnxruntime-react-native/package.json'))

function check() {
  const { version } = JSON.parse(readFileSync(join(library(), 'package.json'), 'utf8'))
  if (version !== VERSION) throw new Error(`plugins/onnxruntime.js knows version ${VERSION} and found ${version}. Is it still needed?`)
}

/** Gradle 9 took VersionNumber away. And without a fixed version, each build would take whichever came out last. */
const GRADLE = `// onnxruntime-react-native
ext.VersionNumber = [parse: { String version -> version.tokenize('.-').take(2).inject(0) { sum, part -> sum * 1000 + part.toInteger() } }]
allprojects {
  configurations.configureEach {
    resolutionStrategy.eachDependency { wanted ->
      if (wanted.requested.group == 'com.microsoft.onnxruntime') wanted.useVersion '${VERSION}'
    }
  }
}

`

/** The class it asks for the runtime is gone. The bridge that took its place answers the same question. */
const OLD = `    RCTCxxBridge* cxxBridge = (RCTCxxBridge*)_bridge;
    if (cxxBridge == nil) {
      return @false;
    }

    auto jsiRuntime = (facebook::jsi::Runtime*)cxxBridge.runtime;`
const NEW = '    auto jsiRuntime = (facebook::jsi::Runtime*)[_bridge runtime];'
const DECLARED = '@interface RCTBridge (JSIRuntime)\n- (void*)runtime;\n@end\n\n@implementation OnnxruntimeModule'

function fixBridge() {
  const file = join(library(), 'ios/OnnxruntimeModule.mm')
  const code = readFileSync(file, 'utf8')
  if (code.includes(NEW)) return
  if (!code.includes(OLD)) throw new Error('OnnxruntimeModule.mm is not the one plugins/onnxruntime.js knows')
  writeFileSync(file, code.replace(OLD, NEW).replace('@implementation OnnxruntimeModule', DECLARED))
}

const PODSPEC = `Pod::Spec.new do |s|
  s.name = 'onnxruntime-c'
  s.version = '${VERSION}'
  s.summary = 'ONNX Runtime, from the package that Microsoft signs for NuGet'
  s.homepage = 'https://github.com/microsoft/onnxruntime'
  s.license = { :type => 'MIT', :file => 'LICENSE' }
  s.author = 'Microsoft'
  s.source = { :http => '${PACKAGE.url}' }
  s.platform = :ios, '15.1'
  s.static_framework = true
  s.vendored_frameworks = 'onnxruntime.xcframework'
  s.source_files = 'Headers/*.h'
  s.weak_framework = 'CoreML'
  s.library = 'c++'
end
`

/** The same library that CocoaPods used to download, taken from NuGet and checked before it is opened. */
async function fetchPod(pod) {
  if (existsSync(join(pod, 'onnxruntime-c.podspec'))) return
  const answer = await fetch(PACKAGE.url)
  if (!answer.ok) throw new Error(`NuGet answered ${answer.status}`)
  const data = Buffer.from(await answer.arrayBuffer())
  const found = createHash('sha256').update(data).digest('hex')
  if (found !== PACKAGE.sha256) throw new Error(`ONNX Runtime ${VERSION} is not the file expected: ${found}`)
  const work = mkdtempSync(join(tmpdir(), 'onnxruntime-'))
  try {
    writeFileSync(join(work, 'package.zip'), data)
    execFileSync('unzip', ['-q', 'package.zip', 'LICENSE', 'runtimes/ios/native/onnxruntime.xcframework.zip'], { cwd: work })
    mkdirSync(pod, { recursive: true })
    execFileSync('unzip', ['-q', '-o', join(work, 'runtimes/ios/native/onnxruntime.xcframework.zip'), '-d', pod])
    execFileSync('cp', ['-R', join(pod, 'onnxruntime.xcframework/ios-arm64/onnxruntime.framework/Headers'), join(pod, 'Headers')])
    renameSync(join(work, 'LICENSE'), join(pod, 'LICENSE'))
    writeFileSync(join(pod, 'onnxruntime-c.podspec'), PODSPEC)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

module.exports = function withOnnxRuntime(config) {
  config = withProjectBuildGradle(config, (c) => {
    check()
    // Before the plugins, because they start reading the other projects.
    if (!c.modResults.contents.includes('ext.VersionNumber')) c.modResults.contents = c.modResults.contents.replace(/^apply plugin/m, `${GRADLE}apply plugin`)
    return c
  })
  return withDangerousMod(config, [
    'ios',
    async (c) => {
      check()
      fixBridge()
      const ios = c.modRequest.platformProjectRoot
      await fetchPod(join(ios, 'onnxruntime-c'))
      const file = join(ios, 'Podfile')
      const podfile = readFileSync(file, 'utf8')
      if (!podfile.includes('onnxruntime-c')) writeFileSync(file, podfile.replace(/^(target .+ do)$/m, "$1\n  pod 'onnxruntime-c', :path => './onnxruntime-c'"))
      return c
    },
  ])
}
