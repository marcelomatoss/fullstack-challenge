import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { walletService } from '@/services/wallet.service'
import type { Wallet } from '@/services/wallet.service'
import { useEffect, useRef } from 'react'

export function useWallet() {
  const auth = useAuth()
  const token = auth.user?.access_token
  const queryClient = useQueryClient()
  const creatingRef = useRef(false)

  const query = useQuery<Wallet>({
    queryKey: ['wallet'],
    queryFn: () => walletService.getMyWallet(token!),
    enabled: !!token,
    refetchInterval: 5000,
    retry: 1,
  })

  // Auto-criar wallet se nao existe (404)
  useEffect(() => {
    if (query.isError && token && !creatingRef.current) {
      creatingRef.current = true
      walletService.createWallet(token)
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ['wallet'] })
        })
        .catch(() => {})
        .finally(() => { creatingRef.current = false })
    }
  }, [query.isError, token, queryClient])

  return query
}

export function useCreateWallet() {
  const auth = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => walletService.createWallet(auth.user!.access_token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wallet'] }),
  })
}
