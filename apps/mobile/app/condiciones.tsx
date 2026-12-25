import { Meta } from '../src/ui/meta'
import { Out } from '../src/ui/button'
import { Table, Zone } from '../src/ui/table'
import { Ask, Body, Small, Title } from '../src/ui/text'

const wide = { maxWidth: 700 }

export default function Terms() {
  return (
    <Table>
      <Meta title="Condiciones de doce" says="Qué puedes compartir, qué no, y hasta dónde vale lo que dice la app." />
      <Zone style={wide}>
        <Title>Lo que aceptas al usarla</Title>
        <Body>Usar doce es gratis y no pide cuenta. Si creas un enlace para compartir una jugada, aceptas lo que sigue.</Body>
        <Small>Vale desde el 25 de diciembre de 2026.</Small>
      </Zone>
      <Zone style={wide}>
        <Ask>El video que compartes</Ask>
        <Body>Tiene que ser una jugada de fútbol que ya sea pública en su red. No sirve para mostrar agresiones fuera del juego, contenido sexual, odio, ni para señalar o acosar a alguien.</Body>
        <Body>Si alguien reporta el video, se quita del enlace en ese momento. Si un enlace incumple esto, lo borro entero.</Body>
      </Zone>
      <Zone style={wide}>
        <Ask>El video que analizas</Ask>
        <Body>Los derechos de un video son de quien lo grabó o lo transmite. doce no lo descarga de ninguna red ni lo guarda: abre el archivo que ya tienes, o muestra el reproductor de la red donde está publicado.</Body>
      </Zone>
      <Zone style={wide}>
        <Ask>Lo que dice la app</Ask>
        <Body>Es una lectura del reglamento a partir de lo que se ve y de lo que respondes. No es una decisión oficial, puede equivocarse y no sirve para reclamar un resultado ni para apostar.</Body>
        <Body>Los nombres de ligas y equipos son de sus dueños y aparecen solo para saber de qué partido se habla. Ninguna liga, club ni federación participa en doce ni la respalda.</Body>
      </Zone>
      <Zone style={wide}>
        <Ask>Contacto</Ask>
        <Body>Todo se atiende en <Out href="https://github.com/DiegoFranciscoG/doce/issues">la página del proyecto</Out>.</Body>
      </Zone>
    </Table>
  )
}
