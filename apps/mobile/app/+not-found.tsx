import { Link } from 'expo-router'
import { Table } from '../src/ui/table'
import { Body, Strong, Title } from '../src/ui/text'

export default function NotFound() {
  return (
    <Table>
      <Title>Fuera de la cancha</Title>
      <Body>Esa página no existe.</Body>
      <Link href="/"><Strong>Volver a calificar</Strong></Link>
    </Table>
  )
}
