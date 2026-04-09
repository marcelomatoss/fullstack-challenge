import { useAuth } from 'react-oidc-context'
import { Button } from '@/components/ui/button'
import { LogIn, LogOut } from 'lucide-react'

export function LoginButton() {
  const auth = useAuth()

  if (auth.isAuthenticated) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => auth.signoutRedirect()}
      >
        <LogOut className="w-4 h-4" />
        Sair
      </Button>
    )
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => auth.signinRedirect()}
    >
      <LogIn className="w-4 h-4" />
      Entrar
    </Button>
  )
}
