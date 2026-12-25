import { useSyncExternalStore } from 'react'
import { Dimensions } from 'react-native'

const watch = (tell: () => void) => {
  const listening = Dimensions.addEventListener('change', tell)
  return () => listening.remove()
}

/**
 * Width of the window. The pages are written ahead of time as if every screen were a phone, and React keeps that
 * markup when it wakes up. Reading the real width only after that keeps wide screens from staying with a phone layout.
 */
export const useWidth = () => useSyncExternalStore(watch, () => Dimensions.get('window').width, () => 390)
