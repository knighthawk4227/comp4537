import { createFileRoute } from '@tanstack/react-router'
import AuthFlipCard from '@/components/AuthFlipCard'

export const Route = createFileRoute('/signup')({
  component: SignupPage,
})

function SignupPage() {
  return <AuthFlipCard initialMode="signup" />
}
