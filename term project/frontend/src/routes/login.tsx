import { createFileRoute } from '@tanstack/react-router'
import AuthFlipCard from '@/components/AuthFlipCard'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  return <AuthFlipCard initialMode="login" />
}
