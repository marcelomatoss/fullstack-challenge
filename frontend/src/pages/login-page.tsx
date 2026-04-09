import { useAuth } from 'react-oidc-context'
import { Navigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'
import { Rocket, Shield, Zap, TrendingUp } from 'lucide-react'

const stats = [
  { value: '100x', label: 'Multiplicador Máx', color: 'text-primary' },
  { value: 'R$1', label: 'Aposta Mínima', color: 'text-warning' },
  { value: '96%', label: 'RTP', color: 'text-blue-400' },
  { value: 'Provably Fair', label: 'Verificável', color: 'text-purple-400' },
]

const features = [
  { icon: Zap, text: 'Resultados em tempo real' },
  { icon: Shield, text: 'Algoritmo verificável' },
  { icon: TrendingUp, text: 'Cashout automático' },
]

export function LoginPage() {
  const auth = useAuth()

  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 overflow-hidden">
      {/* Background decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-primary/4 rounded-full blur-[120px] -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[400px] bg-purple-600/5 rounded-full blur-[100px] translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[400px] bg-danger/4 rounded-full blur-[100px] translate-y-1/2" />

        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-5xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
        {/* Left side - Branding */}
        <motion.div
          className="flex flex-col gap-8"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Logo */}
          <div className="flex items-center gap-4">
            <motion.div
              className="relative w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgba(0,230,118,0.2) 0%, rgba(0,230,118,0.05) 100%)',
                border: '1px solid rgba(0,230,118,0.3)',
                boxShadow: '0 0 40px rgba(0,230,118,0.15)',
              }}
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Rocket className="w-8 h-8 text-primary" />
              <div className="absolute inset-0 rounded-2xl bg-primary/5 blur-xl" />
            </motion.div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.3em] text-text-muted mb-1">
                Bem-vindo ao
              </div>
              <h1 className="text-3xl font-black tracking-tight">
                <span className="text-primary" style={{ textShadow: '0 0 30px rgba(0,230,118,0.5)' }}>
                  JUNGLE
                </span>
                <span className="text-text"> CRASH</span>
              </h1>
            </div>
          </div>

          {/* Tagline */}
          <div className="space-y-3">
            <p className="text-4xl font-extrabold text-text leading-tight">
              Aposte, acelere,
              <br />
              <span className="gradient-text">cash out a tempo.</span>
            </p>
            <p className="text-text-muted text-lg leading-relaxed">
              O jogo de crash mais emocionante. Veja o multiplicador subir e saia antes do crash!
            </p>
          </div>

          {/* Features */}
          <div className="flex flex-col gap-3">
            {features.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-text-muted">
                <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-3.5 h-3.5 text-primary" />
                </div>
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl p-3 text-center"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className={`text-lg font-black font-mono ${stat.color}`}>{stat.value}</div>
                <div className="text-[10px] text-text-dim mt-0.5 leading-tight">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right side - Login card */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div
            className="rounded-3xl p-8 flex flex-col gap-8"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 40px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',
            }}
          >
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-text">Pronto para jogar?</h2>
              <p className="text-text-muted text-sm">
                Faça login para começar a apostar com dinheiro virtual
              </p>
            </div>

            {/* Crash animation preview */}
            <div
              className="rounded-2xl h-36 relative overflow-hidden flex items-center justify-center"
              style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.04)' }}
            >
              <div className="absolute inset-0">
                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
              </div>
              <motion.div
                className="text-6xl font-black font-mono text-primary"
                style={{ textShadow: '0 0 40px rgba(0,230,118,0.6)' }}
                animate={{
                  textShadow: [
                    '0 0 30px rgba(0,230,118,0.4)',
                    '0 0 60px rgba(0,230,118,0.8)',
                    '0 0 30px rgba(0,230,118,0.4)',
                  ]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <MultiplierCounter />
              </motion.div>
              <div className="absolute bottom-3 right-3 text-[10px] font-mono text-text-dim">
                LIVE
              </div>
              <div
                className="absolute bottom-3 right-3 w-2 h-2 rounded-full bg-primary"
                style={{ boxShadow: '0 0 8px rgba(0,230,118,0.8)' }}
              />
            </div>

            <Button
              size="xl"
              className="w-full text-base font-black tracking-wide rounded-2xl"
              onClick={() => auth.signinRedirect()}
              disabled={auth.isLoading}
            >
              {auth.isLoading ? (
                <motion.div
                  className="w-5 h-5 border-2 border-background/30 border-t-background rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
              ) : (
                <>
                  <Rocket className="w-5 h-5" />
                  Entrar e Jogar
                </>
              )}
            </Button>

            <p className="text-center text-xs text-text-dim">
              Ao entrar, você concorda com os termos de uso.
              <br />Este é um ambiente de demonstração com dinheiro virtual.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

// Animated multiplier counter for the preview card
function MultiplierCounter() {
  return (
    <motion.span
      animate={{ opacity: [0.8, 1, 0.8] }}
      transition={{ duration: 1.5, repeat: Infinity }}
    >
      3.47x
    </motion.span>
  )
}
