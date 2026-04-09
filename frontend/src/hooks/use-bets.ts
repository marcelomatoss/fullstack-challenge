import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { gameService } from '@/services/game.service'
import { toast } from 'sonner'

export function usePlaceBet() {
  const auth = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ amount, autoCashout }: { amount: number; autoCashout?: number }) =>
      gameService.placeBet(auth.user!.access_token, amount, autoCashout),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      toast.success('Aposta realizada!')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao apostar')
    },
  })
}

export function useCashout() {
  const auth = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => gameService.cashout(auth.user!.access_token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
      toast.success('Cash out realizado!')
    },
    onError: (error: Error) => {
      // Race condition: rodada crashou entre o clique e o request - nao mostrar erro
      const msg = error.message || ''
      if (msg.includes('not in running phase') || msg.includes('not active')) {
        return
      }
      toast.error(msg || 'Erro ao sacar')
    },
  })
}
