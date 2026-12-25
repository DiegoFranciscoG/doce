import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html'
import type { PropsWithChildren } from 'react'
import { FONT } from '../src/letters'

// On a phone the letters travel inside the app. A browser has to be told where they are.
const folder = `${process.env.EXPO_BASE_URL ?? ''}/fonts`
const letters = Object.values(FONT)
const faces = letters.map((name) => `@font-face{font-family:"${name}";src:url("${folder}/${name}.woff2") format("woff2");font-display:swap}`).join('')

/** The page around the app. The nodes of the context carry the styles, the title and the program itself. */
export default function Html({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext()
  return (
    <html {...htmlAttributes} lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#16307F" />
        {letters.map((name) => <link key={name} rel="preload" href={`${folder}/${name}.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />)}
        <style dangerouslySetInnerHTML={{ __html: faces }} />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  )
}
