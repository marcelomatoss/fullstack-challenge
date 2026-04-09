import { Bet } from '../entities/bet.entity';

export interface IBetRepository {
  findByRoundAndPlayer(
    roundId: string,
    playerId: string,
  ): Promise<Bet | null>;
  findByPlayer(
    playerId: string,
    page: number,
    limit: number,
  ): Promise<{ bets: Bet[]; total: number }>;
  save(bet: Bet): Promise<Bet>;
  update(bet: Bet): Promise<Bet>;
  findByRound(roundId: string): Promise<Bet[]>;
  getLeaderboard(period: 'day' | 'week' | 'all', limit: number): Promise<Array<{
    playerName: string;
    playerId: string;
    totalProfit: bigint;
    totalBets: number;
  }>>;
}

export const BET_REPOSITORY = Symbol('IBetRepository');
