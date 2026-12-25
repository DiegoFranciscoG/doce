import { Out } from '../src/ui/button'
import { Table, Zone } from '../src/ui/table'
import { Ask, Body, Small, Strong, Title } from '../src/ui/text'
import { Meta } from '../src/ui/meta'
import { RULINGS } from '../src/play'

const wide = { maxWidth: 700 }
const m = RULINGS.measured

export default function HowItWorks() {
  return (
    <Table>
      <Meta title="Cómo funciona doce y cuánto acierta" says="Con cuántas jugadas reales se probó, en cuántas acierta y en qué falla." />
      <Zone style={wide}>
        <Title>Qué hace y qué no</Title>
        <Body>
          doce separa dos cosas que en una discusión de fútbol van mezcladas: qué pasó y qué manda el reglamento. Lo segundo lo resuelve bien. Lo primero lo mira contigo, porque un programa solo no alcanza.
        </Body>
      </Zone>
      <Zone style={wide}>
        <Ask>{`El reglamento: ${m.agrees} de ${m.checked}`}</Ask>
        <Body>
          {`Le di los hechos que describe el panel oficial de la Premier League en ${m.checked} jugadas de esta temporada. En ${m.agrees} llegó a la misma conclusión sobre si el árbitro acertó, y encontró ${m.found} de los ${m.wrong} errores.`}
        </Body>
        <Body>También da la decisión oficial en las 117 situaciones del manual de la federación española.</Body>
        <Body>Las jornadas 1, 2, 4 y 5 las cargué cuando el reglamento ya estaba terminado: coincidió en las 80 jugadas.</Body>
        <Small>Los hechos los pasé a mano desde los documentos, sabiendo el resultado. Esto prueba el reglamento, no la lectura del video.</Small>
      </Zone>
      <Zone style={wide}>
        <Ask>Las preguntas: unas cuatro</Ask>
        <Body>
          {`Pregunto primero dónde fue y qué pasó. Después, solo lo que más cambiaría la decisión. Simulando las respuestas con esas mismas jugadas, con dos o tres más se llega a ${m.asking}. Sin ninguna más, a ${m.withoutAsking}.`}
        </Body>
      </Zone>
      <Zone style={wide}>
        <Ask>El video solo: 1 de 5</Ask>
        <Body>
          Lo probé con cinco jugadas reales, filmadas desde 14 cámaras y calificadas por un árbitro. El momento del cruce aparece entre las tres opciones en 12 de los 14 videos. Pero al decidir falta o no falta sin preguntar nada, acertó una de cinco. En las tomas lejanas no se distinguen los cuerpos.
        </Body>
        <Small>
          Cinco jugadas son muy pocas para dar un porcentaje. Son las de muestra de <Out href="https://github.com/SoccerNet/sn-mvfoul">SoccerNet-MVFoul</Out>.
        </Small>
      </Zone>
      <Zone style={wide}>
        <Ask>A los árbitros también les cuesta</Ask>
        <Body>
          En un estudio con video, los árbitros acertaron la gravedad de la falta 60 de cada 100 veces, y entre ellos se pusieron de acuerdo poco. El mejor programa de 2025 llegó a 56 % en una medida parecida, que no se compara directo con la otra.
        </Body>
        <Small>
          <Out href="https://arxiv.org/abs/2407.12483">Estudio con árbitros, 2024</Out> y <Out href="https://arxiv.org/abs/2508.19182">programa de 2025</Out>
        </Small>
      </Zone>
      <Zone style={wide}>
        <Ask>Goles</Ask>
        <Body>Todavía no los busca. Encuentra cruces entre rivales y caídas, que es donde nacen los penales, las faltas y las rojas.</Body>
      </Zone>
      <Zone style={wide}>
        <Ask>Con qué está hecho</Ask>
        <Body>
          Los modelos que ven jugadores, pelota y posturas son <Strong>RF-DETR</Strong>, de licencia Apache 2.0, y corren en tu aparato con ONNX Runtime. El código es abierto: <Out href="https://github.com/DiegoFranciscoG/doce">está en GitHub</Out>.
        </Body>
      </Zone>
    </Table>
  )
}
