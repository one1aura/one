import { createFileRoute } from '@tanstack/react-router'
import GeneratorHub from '../components/GeneratorHub'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return <GeneratorHub />
}
