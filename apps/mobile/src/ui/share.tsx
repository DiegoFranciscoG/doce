import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { Share, StyleSheet, View } from 'react-native'
import { hasApi, saveShare } from '../api'
import { UNSEEN } from '../flow'
import { usePlay } from '../play'
import { isWeb } from '../theme'
import { Button } from './button'
import { Zone } from './table'
import { Ask, Body, Small, Strong } from './text'

const SITE = process.env.EXPO_PUBLIC_SITE ?? (isWeb && typeof location !== 'undefined' ? location.origin : 'https://diegofranciscog.github.io/doce')

/** Turns the verdict into a link. It carries the answers and the match, never the video. */
export function ShareBox() {
  const { facts, call, guidance, match, link } = usePlay()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState<{ url: string; until: string } | null>(null)
  if (!hasApi) return null

  async function save() {
    setState('busy')
    try {
      const r = await saveShare({
        facts: Object.fromEntries(Object.entries(facts).filter(([, v]) => v !== UNSEEN)),
        call,
        guidance,
        competition: match.competition,
        home: match.home || null,
        away: match.away || null,
        date: match.date,
        minute: match.minute,
        links: link ? [link.url] : [],
      })
      setSaved({ url: `${SITE}/j/${r.id}`, until: r.expiresAt })
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  async function send(url: string) {
    if (!isWeb) return void Share.share({ message: url })
    await Clipboard.setStringAsync(url)
    setCopied(true)
  }

  return (
    <Zone>
      <Ask>Mándala a quien no te cree</Ask>
      <Body>El enlace guarda tus respuestas y el partido durante 90 días. El video no va incluido y nadie sabe quién lo creó.</Body>
      {!saved && <Button onPress={save} disabled={state === 'busy'}>{state === 'busy' ? 'Creando el enlace' : 'Crear enlace'}</Button>}
      {state === 'failed' && <Strong role="alert">No se pudo crear el enlace. Intenta otra vez.</Strong>}
      {saved && (
        <View style={styles.row}>
          <Small selectable>{saved.url}</Small>
          <Button kind="plain" onPress={() => void send(saved.url)}>{!isWeb ? 'Compartir enlace' : copied ? 'Enlace copiado' : 'Copiar enlace'}</Button>
        </View>
      )}
    </Zone>
  )
}

const styles = StyleSheet.create({ row: { gap: 10 } })
