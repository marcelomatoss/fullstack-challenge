import { AuthProvider as OidcAuthProvider } from 'react-oidc-context'
import type { ReactNode } from 'react'

const oidcConfig = {
  authority: import.meta.env.VITE_KEYCLOAK_URL || 'http://localhost:8080/realms/crash-game',
  client_id: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'crash-game-client',
  redirect_uri: `${window.location.origin}/callback`,
  post_logout_redirect_uri: window.location.origin,
  scope: 'openid profile email',
  response_type: 'code',
  automaticSilentRenew: true,
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return <OidcAuthProvider {...oidcConfig}>{children}</OidcAuthProvider>
}
