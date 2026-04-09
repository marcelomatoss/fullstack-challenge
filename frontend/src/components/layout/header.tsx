import { useAuth } from 'react-oidc-context'
import { useWallet } from '@/hooks/use-wallet'
import { useGameState } from '@/hooks/use-game-state'
import { LoginButton } from '@/components/auth/login-button'
import { formatCurrency } from '@/lib/utils'
import { Wifi, WifiOff, Rocket, LogOut } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useState, useRef, useEffect } from 'react'

export function Header() {
  const auth = useAuth()
  const wallet = useWallet()
  const { isConnected } = useGameState()
  const [showMenu, setShowMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const username = auth.user?.profile.preferred_username
    || auth.user?.profile.name
    || 'Jogador'

  // Fecha menu ao clicar fora
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false)
      }
    }
    if (showMenu) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showMenu])

  return (
    <header
      className="flex items-center justify-between px-5 h-14 relative z-30 shrink-0"
      style={{
        background: 'rgba(6,6,16,0.92)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Left: Logo + status */}
      <div className="flex items-center gap-3">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: 'linear-gradient(135deg, rgba(0,230,118,0.2), rgba(0,230,118,0.06))',
            border: '1px solid rgba(0,230,118,0.3)',
          }}
        >
          <Rocket className="w-4 h-4 text-primary" />
        </div>

        <span className="font-black text-lg tracking-tight select-none">
          <span className="text-primary" style={{ textShadow: '0 0 20px rgba(0,230,118,0.4)' }}>JUNGLE</span>
          <span className="text-text/80"> CRASH</span>
        </span>

        <div className="hidden sm:flex items-center gap-1.5 ml-3 select-none">
          <div
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isConnected ? 'bg-primary' : 'bg-danger'}`}
            style={isConnected ? { boxShadow: '0 0 6px rgba(0,230,118,0.8)' } : {}}
          />
          <span className={`text-[11px] font-medium ${isConnected ? 'text-primary/70' : 'text-danger/70'}`}>
            {isConnected ? 'Ao vivo' : 'Offline'}
          </span>
        </div>

        <div className="sm:hidden ml-1">
          {isConnected
            ? <Wifi className="w-3.5 h-3.5 text-primary/60" />
            : <WifiOff className="w-3.5 h-3.5 text-danger/60" />
          }
        </div>
      </div>

      {/* Right: Wallet + User */}
      <div className="flex items-center gap-2.5">
        {/* Wallet pill */}
        {auth.isAuthenticated && (
          <div
            className="flex items-center gap-2 h-9 px-3.5 rounded-xl select-none"
            style={{
              background: 'rgba(0,230,118,0.06)',
              border: '1px solid rgba(0,230,118,0.12)',
            }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0"
              style={{ boxShadow: '0 0 6px rgba(0,230,118,0.8)' }}
            />
            {wallet.isLoading ? (
              <Skeleton className="w-16 h-3.5 rounded" style={{ background: 'rgba(255,255,255,0.08)' }} />
            ) : wallet.data ? (
              <span className="font-mono font-bold text-sm text-primary whitespace-nowrap">
                {formatCurrency(Number(wallet.data.balanceCents))}
              </span>
            ) : (
              <span className="text-xs font-mono text-text-muted">R$ --</span>
            )}
          </div>
        )}

        {/* User button + dropdown */}
        {auth.isAuthenticated ? (
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-xl transition-colors select-none"
              style={{
                background: showMenu ? 'rgba(255,255,255,0.06)' : 'transparent',
              }}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-black text-background flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #00e676, #00bcd4)' }}
              >
                {username[0].toUpperCase()}
              </div>
              <span className="text-sm font-medium text-text/80 hidden sm:block max-w-[90px] truncate">
                {username}
              </span>
            </button>

            {showMenu && (
              <div
                className="absolute right-0 top-[calc(100%+8px)] w-64 rounded-2xl overflow-hidden z-50"
                style={{
                  background: 'rgba(10,10,22,0.98)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  boxShadow: '0 20px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.03)',
                  backdropFilter: 'blur(24px)',
                }}
              >
                {/* User info */}
                <div className="p-5 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-background flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #00e676, #00bcd4)' }}
                    >
                      {username[0].toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-text truncate">{username}</p>
                      <p className="text-[11px] text-text-dim truncate mt-0.5">
                        {auth.user?.profile.email || 'jogador'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Balance */}
                {wallet.data && (
                  <div
                    className="px-5 py-3.5 flex items-center justify-between"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <span className="text-[11px] text-text-dim uppercase tracking-wider font-semibold">Saldo</span>
                    <span className="text-sm font-mono font-bold text-primary">
                      {formatCurrency(Number(wallet.data.balanceCents))}
                    </span>
                  </div>
                )}

                {/* Logout */}
                <div className="p-2.5">
                  <button
                    className="w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium transition-colors"
                    style={{ color: '#ff5577' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,23,68,0.08)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    onClick={() => { setShowMenu(false); auth.signoutRedirect() }}
                  >
                    <LogOut className="w-4 h-4" />
                    Sair da conta
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <LoginButton />
        )}
      </div>
    </header>
  )
}
