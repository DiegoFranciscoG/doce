import { Out } from '../src/ui/button'
import { Table, Zone } from '../src/ui/table'
import { Ask, Body, Small, Title } from '../src/ui/text'
import { Meta } from '../src/ui/meta'

const wide = { maxWidth: 700 }

export default function Privacy() {
  return (
    <Table>
      <Meta title="Privacidad de doce" says="El video se analiza en tu aparato y no se sube a ningún servidor." />
      <Zone style={wide}>
        <Title>Tu video no sale de tu aparato</Title>
        <Body>La app lo abre, lo mira y lo cierra ahí mismo. No se sube a ningún servidor, no se guarda copia y nadie más lo ve. No hay cuentas, anuncios ni programas que sigan lo que haces.</Body>
        <Small>Vale desde el 25 de diciembre de 2026, para la web y para las apps de Android y iPhone.</Small>
      </Zone>
      <Zone style={wide}>
        <Ask>Qué sale de tu aparato, y solo si lo pides</Ask>
        <Body>Al buscar otras cámaras, enviamos a nuestro servidor los dos equipos, la fecha y el tipo de jugada. El servidor se lo pregunta a YouTube y guarda la respuesta un día.</Body>
        <Body>Al crear un enlace, guardamos tus respuestas, el partido y el enlace del video si pegaste uno. Se borra a los 90 días. No guardamos quién lo creó.</Body>
        <Body>Al descargar la lista de competiciones, tu aparato se conecta a GitHub.</Body>
      </Zone>
      <Zone style={wide}>
        <Ask>Los servicios de otros</Ask>
        <Body>
          Si ves aquí un video de YouTube, TikTok, Instagram, Facebook o X, lo muestra el reproductor de esa red, con sus propias reglas y sus propias cookies. La búsqueda usa los servicios de YouTube: valen sus <Out href="https://www.youtube.com/t/terms">condiciones</Out> y la <Out href="https://policies.google.com/privacy">política de privacidad de Google</Out>.
        </Body>
        <Body>Nuestro servidor corre en Cloudflare, que ve tu dirección de internet mientras responde, como cualquier página. La usamos solo para frenar abusos durante un minuto y no la guardamos.</Body>
      </Zone>
      <Zone style={wide}>
        <Ask>Borrar un enlace antes</Ask>
        <Body>
          Al crearlo aparece el botón para borrarlo. Si ya cerraste esa pantalla, escribe la dirección del enlace en <Out href="https://github.com/DiegoFranciscoG/doce/issues">la página del proyecto</Out> y se borra.
        </Body>
      </Zone>
      <Zone style={wide}>
        <Ask>Reportar un video</Ask>
        <Body>Quien abre una jugada compartida puede reportar su video, y desaparece del enlace en ese momento. Para cualquier otra cosa, escribe en <Out href="https://github.com/DiegoFranciscoG/doce/issues">la página del proyecto</Out>.</Body>
      </Zone>
      <Zone style={wide}>
        <Ask>Menores</Ask>
        <Body>La app no pide ni guarda datos de nadie, tampoco de menores. Si grabas un partido de niños, el video se queda en tu teléfono.</Body>
      </Zone>
    </Table>
  )
}
