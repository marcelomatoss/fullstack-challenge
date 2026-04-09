import { apiRequest } from './api'

export interface Wallet {
  id: string
  balanceCents: number
}

export const walletService = {
  createWallet: (token: string) =>
    apiRequest<Wallet>('/wallets', { method: 'POST' }, token),

  getMyWallet: (token: string) =>
    apiRequest<Wallet>('/wallets/me', {}, token),
}
