import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { IBetRepository } from '../../domain/repositories/bet.repository';
import { Bet, BetStatus } from '../../domain/entities/bet.entity';
import { Bet as PrismaBet, BetStatus as PrismaBetStatus } from '@prisma/client';

@Injectable()
export class BetPrismaRepository implements IBetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByRoundAndPlayer(
    roundId: string,
    playerId: string,
  ): Promise<Bet | null> {
    const record = await this.prisma.bet.findUnique({
      where: { roundId_playerId: { roundId, playerId } },
    });
    if (!record) return null;
    return this.toDomain(record);
  }

  async findByPlayer(
    playerId: string,
    page: number,
    limit: number,
  ): Promise<{ bets: Bet[]; total: number }> {
    const [records, total] = await Promise.all([
      this.prisma.bet.findMany({
        where: { playerId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.bet.count({ where: { playerId } }),
    ]);

    return {
      bets: records.map((r) => this.toDomain(r)),
      total,
    };
  }

  async save(bet: Bet): Promise<Bet> {
    const record = await this.prisma.bet.create({
      data: {
        id: bet.id,
        roundId: bet.roundId,
        playerId: bet.playerId,
        playerName: bet.playerName,
        amountCents: bet.amountCents,
        status: bet.status as PrismaBetStatus,
        cashoutMultiplier: bet.cashoutMultiplier,
        payoutCents: bet.payoutCents,
        autoCashout: bet.autoCashout,
      },
    });
    return this.toDomain(record);
  }

  async update(bet: Bet): Promise<Bet> {
    const record = await this.prisma.bet.update({
      where: { id: bet.id },
      data: {
        status: bet.status as PrismaBetStatus,
        cashoutMultiplier: bet.cashoutMultiplier,
        payoutCents: bet.payoutCents,
      },
    });
    return this.toDomain(record);
  }

  async findByRound(roundId: string): Promise<Bet[]> {
    const records = await this.prisma.bet.findMany({
      where: { roundId },
      orderBy: { createdAt: 'asc' },
    });
    return records.map((r) => this.toDomain(r));
  }

  async getLeaderboard(
    period: 'day' | 'week' | 'all',
    limit: number,
  ): Promise<Array<{ playerName: string; playerId: string; totalProfit: bigint; totalBets: number }>> {
    let dateFilter: Date | undefined;
    const now = new Date();
    if (period === 'day') {
      dateFilter = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (period === 'week') {
      dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const where: Record<string, unknown> = {
      status: { in: ['CASHED_OUT', 'LOST'] },
    };
    if (dateFilter) {
      where.createdAt = { gte: dateFilter };
    }

    // Get all resolved bets for the period
    const bets = await this.prisma.bet.findMany({
      where: where as any,
      select: {
        playerId: true,
        playerName: true,
        amountCents: true,
        payoutCents: true,
        status: true,
      },
    });

    // Aggregate by player
    const playerMap = new Map<string, { playerName: string; profit: bigint; bets: number }>();
    for (const bet of bets) {
      const existing = playerMap.get(bet.playerId) || { playerName: bet.playerName, profit: 0n, bets: 0 };
      existing.bets++;
      if (bet.status === 'CASHED_OUT' && bet.payoutCents) {
        existing.profit += bet.payoutCents - bet.amountCents;
      } else {
        existing.profit -= bet.amountCents;
      }
      playerMap.set(bet.playerId, existing);
    }

    // Sort by profit descending and take top N
    return Array.from(playerMap.entries())
      .map(([playerId, data]) => ({
        playerId,
        playerName: data.playerName,
        totalProfit: data.profit,
        totalBets: data.bets,
      }))
      .sort((a, b) => (b.totalProfit > a.totalProfit ? 1 : -1))
      .slice(0, limit);
  }

  private toDomain(record: PrismaBet): Bet {
    return new Bet({
      id: record.id,
      roundId: record.roundId,
      playerId: record.playerId,
      playerName: record.playerName,
      amountCents: record.amountCents,
      status: record.status as unknown as BetStatus,
      cashoutMultiplier: record.cashoutMultiplier,
      payoutCents: record.payoutCents,
      autoCashout: record.autoCashout,
      createdAt: record.createdAt,
    });
  }
}
