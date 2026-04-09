import { apiRequest } from './api'

export const gameService = {
  getCurrentRound: () =>
    apiRequest('/games/rounds/current'),

  getRoundHistory: (page = 1, limit = 20) =>
    apiRequest(`/games/rounds/history?page=${page}&limit=${limit}`),

  verifyRound: (roundId: string) =>
    apiRequest(`/games/rounds/${roundId}/verify`),

  getMyBets: (token: string, page = 1, limit = 20) =>
    apiRequest(`/games/bets/me?page=${page}&limit=${limit}`, {}, token),

  placeBet: (token: string, amount: number, autoCashout?: number) =>
    apiRequest('/games/bet', {
      method: 'POST',
      body: JSON.stringify({ amount, autoCashout }),
    }, token),

  cashout: (token: string) =>
    apiRequest('/games/bet/cashout', { method: 'POST' }, token),

  getLeaderboard: (period: string = 'week', limit: number = 10) =>
    apiRequest<Array<{ playerName: string; totalProfit: string; totalBets: number }>>(
      `/games/leaderboard?period=${period}&limit=${limit}`,
    ),
}
