import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { IRoundRepository } from '../../domain/repositories/round.repository';
import { Round, RoundStatus } from '../../domain/entities/round.entity';
import { Bet, BetStatus } from '../../domain/entities/bet.entity';
import {
  Round as PrismaRound,
  Bet as PrismaBet,
  RoundStatus as PrismaRoundStatus,
  BetStatus as PrismaBetStatus,
} from '@prisma/client';

@Injectable()
export class RoundPrismaRepository implements IRoundRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Round | null> {
    const record = await this.prisma.round.findUnique({
      where: { id },
      include: { bets: true },
    });
    if (!record) return null;
    return this.toDomain(record);
  }

  async findCurrent(): Promise<Round | null> {
    const record = await this.prisma.round.findFirst({
      where: {
        status: { in: ['WAITING', 'BETTING', 'RUNNING'] },
      },
      orderBy: { createdAt: 'desc' },
      include: { bets: true },
    });
    if (!record) return null;
    return this.toDomain(record);
  }

  async findHistory(
    page: number,
    limit: number,
  ): Promise<{ rounds: Round[]; total: number }> {
    const [records, total] = await Promise.all([
      this.prisma.round.findMany({
        where: { status: 'CRASHED' },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { bets: true },
      }),
      this.prisma.round.count({ where: { status: 'CRASHED' } }),
    ]);

    return {
      rounds: records.map((r) => this.toDomain(r)),
      total,
    };
  }

  async save(round: Round): Promise<Round> {
    const record = await this.prisma.round.create({
      data: {
        id: round.id,
        status: round.status as PrismaRoundStatus,
        crashPoint: round.crashPoint,
        seed: round.seed,
        hash: round.hash,
        previousHash: round.previousHash,
        startedAt: round.startedAt,
        crashedAt: round.crashedAt,
      },
      include: { bets: true },
    });
    return this.toDomain(record);
  }

  async update(round: Round): Promise<Round> {
    // Atualiza a round e todos os bets em transacao
    const record = await this.prisma.$transaction(async (tx) => {
      // Atualiza a round
      const updated = await tx.round.update({
        where: { id: round.id },
        data: {
          status: round.status as PrismaRoundStatus,
          crashPoint: round.crashPoint,
          startedAt: round.startedAt,
          crashedAt: round.crashedAt,
        },
      });

      // Upsert de cada bet
      for (const bet of round.allBets) {
        await tx.bet.upsert({
          where: { id: bet.id },
          create: {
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
          update: {
            status: bet.status as PrismaBetStatus,
            cashoutMultiplier: bet.cashoutMultiplier,
            payoutCents: bet.payoutCents,
          },
        });
      }

      return tx.round.findUnique({
        where: { id: round.id },
        include: { bets: true },
      });
    });

    return this.toDomain(record!);
  }

  private toDomain(
    record: PrismaRound & { bets: PrismaBet[] },
  ): Round {
    const bets = record.bets.map(
      (b) =>
        new Bet({
          id: b.id,
          roundId: b.roundId,
          playerId: b.playerId,
          playerName: b.playerName,
          amountCents: b.amountCents,
          status: b.status as unknown as BetStatus,
          cashoutMultiplier: b.cashoutMultiplier,
          payoutCents: b.payoutCents,
          autoCashout: b.autoCashout,
          createdAt: b.createdAt,
        }),
    );

    return new Round({
      id: record.id,
      status: record.status as unknown as RoundStatus,
      crashPoint: record.crashPoint ?? 1,
      seed: record.seed,
      hash: record.hash,
      previousHash: record.previousHash,
      startedAt: record.startedAt,
      crashedAt: record.crashedAt,
      createdAt: record.createdAt,
      bets,
    });
  }
}
