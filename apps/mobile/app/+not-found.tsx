import { Link } from 'expo-router'
import { Table } from '../src/ui/table'
import { Body, Strong, Title } from '../src/ui/text'
import { Meta } from '../src/ui/meta'

export default function NotFound() {
  return (
    <Table>
      <Meta title="Esa página no existe" says="Vuelve al inicio para calificar una jugada." />
      <Title>Fuera de la cancha</Title>
      <Body>Esa página no existe.</Body>
      <Link href="/"><Strong>Volver a calificar</Strong></Link>
    </Table>
  )
}
