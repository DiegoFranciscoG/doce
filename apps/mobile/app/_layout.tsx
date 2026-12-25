import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PlayProvider } from '../src/play'
import { COLOR } from '../src/theme'

export default function Layout() {
  return (
    <SafeAreaProvider>
      <PlayProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLOR.wall }, animation: 'fade' }} />
      </PlayProvider>
    </SafeAreaProvider>
  )
}
