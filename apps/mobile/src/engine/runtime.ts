import type { Models } from '@doce/vision'
import { Asset } from 'expo-asset'
import { InferenceSession, Tensor } from 'onnxruntime-react-native'

let loading: Promise<Models> | null = null

async function start(onStep: (done: number) => void): Promise<Models> {
  const sessions = []
  // They travel inside the app: nothing to download and it works without network.
  for (const file of [require('../../assets/models/detector.onnx'), require('../../assets/models/pose.onnx')] as number[]) {
    const asset = await Asset.fromModule(file).downloadAsync()
    if (!asset.localUri) throw new Error('A model is missing from the app')
    sessions.push(await InferenceSession.create(asset.localUri))
    onStep(sessions.length / 2)
  }
  return { detector: sessions[0], pose: sessions[1], Tensor } as unknown as Models
}

export function loadModels(onStep: (done: number) => void): Promise<Models> {
  loading ??= start(onStep).catch((e: unknown) => {
    loading = null
    throw e
  })
  return loading
}
