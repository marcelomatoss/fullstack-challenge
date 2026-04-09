import { useAuth } from 'react-oidc-context'
import { Navigate } from 'react-router-dom'
import { useEffect } from 'react'

export function CallbackPage() {
  const auth = useAuth()

  useEffect(() => {
    // O react-oidc-context processa o callback automaticamente
    // Se houver erro, redireciona para login
    if (auth.error) {
      console.error('OIDC callback error:', auth.error)
    }
  }, [auth.error])

  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />
  }

  if (auth.error) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        <p className="text-text-muted font-mono text-sm">
          Autenticando...
        </p>
      </div>
    </div>
  )
}
