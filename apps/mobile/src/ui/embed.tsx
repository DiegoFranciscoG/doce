import { View } from 'react-native'
import { WebView } from 'react-native-webview'

const SITE = 'https://diegofranciscog.github.io/doce/'

/** The network's own player. Nothing is downloaded: the video is shown from where it was published. */
export function Embed({ src, title, tall }: { src: string; link: string; title: string; tall?: boolean }) {
  return (
    <View style={{ width: '100%', maxWidth: tall ? 360 : undefined, aspectRatio: tall ? 9 / 16 : 16 / 9 }}>
      {/* YouTube asks who is showing the video, so the request says it. */}
      <WebView source={{ uri: src, headers: { Referer: SITE } }} accessibilityLabel={title} allowsInlineMediaPlayback allowsFullscreenVideo mediaPlaybackRequiresUserAction setSupportMultipleWindows={false} style={{ backgroundColor: '#000' }} />
    </View>
  )
}
