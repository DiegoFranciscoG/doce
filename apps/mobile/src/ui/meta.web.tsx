import { useIsFocused } from 'expo-router'

const SITE = process.env.EXPO_PUBLIC_SITE ?? ''

/** What the browser tab, search engines and link previews show. React moves these tags to the head of the page. */
export function Meta({ title, says }: { title: string; says: string }) {
  // The page before this one stays mounted underneath, and its title would win.
  if (!useIsFocused()) return null
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={says} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={says} />
      <meta property="og:locale" content="es" />
      {SITE && <meta property="og:image" content={`${SITE}/doce.jpg`} />}
      {SITE && <meta name="twitter:card" content="summary_large_image" />}
    </>
  )
}
