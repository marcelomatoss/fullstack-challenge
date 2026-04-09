import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import type { IRoundRepository } from '../../domain/repositories/round.repository';
import { ROUND_REPOSITORY } from '../../domain/repositories/round.repository';
import type { IBetRepository } from '../../domain/repositories/bet.repository';
import { BET_REPOSITORY } from '../../domain/repositories/bet.repository';
import { GameEngineService } from './game-engine.service';
import { RabbitMQService } from '../../infrastructure/messaging/rabbitmq.service';
import { OutboxService } from '../../infrastructure/messaging/outbox.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { GameGateway } from '../../infrastructure/websocket/game.gateway';
import { ProvablyFairService } from '../../domain/services/provably-fair.service';
import { RoundNotInBettingPhaseError } from '../../domain/errors/round-not-in-betting-phase.error';
import { PlayerAlreadyBetError } from '../../domain/errors/player-already-bet.error';
import { InvalidBetAmountError } from '../../domain/errors/invalid-bet-amount.error';
import { RoundNotInRunningPhaseError } from '../../domain/errors/round-not-in-running-phase.error';
import { BetNotFoundError } from '../../domain/errors/bet-not-found.error';
import { Round, RoundStatus } from '../../domain/entities/round.entity';
import { Bet } from '../../domain/entities/bet.entity';
import { BetStatus as PrismaBetStatus, RoundStatus as PrismaRoundStatus } from '@prisma/client';
import { MetricsService } from '../../infrastructure/metrics/metrics.service';

@Injectable()
export class GameService {
  constructor(
    @Inject(ROUND_REPOSITORY)
    private readonly roundRepository: IRoundRepository,
    @Inject(BET_REPOSITORY)
    private readonly betRepository: IBetRepository,
    private readonly gameEngine: GameEngineService,
    private readonly rabbitMQ: RabbitMQService,
    private readonly outboxService: OutboxService,
    private readonly prisma: PrismaService,
    private readonly gateway: GameGateway,
    private readonly metrics: MetricsService,
  ) {}

  async placeBet(
    playerId: string,
    playerName: string,
    amountCents: bigint,
    autoCashout?: number,
  ): Promise<Bet> {
    const round = this.gameEngine.getCurrentRound();
    if (!round) {
      throw new BadRequestException('No active round');
    }

    try {
      const bet = round.placeBet(playerId, playerName, amountCents, autoCashout);

      // Persistir round + salvar no outbox na mesma transacao (garante atomicidade)
      await this.prisma.$transaction(async (tx) => {
        await tx.round.update({
          where: { id: round.id },
          data: {
            status: round.status as unknown as PrismaRoundStatus,
            crashPoint: round.crashPoint,
            startedAt: round.startedAt,
            crashedAt: round.crashedAt,
          },
        });

        for (const b of round.allBets) {
          await tx.bet.upsert({
            where: { id: b.id },
            create: {
              id: b.id,
              roundId: b.roundId,
              playerId: b.playerId,
              playerName: b.playerName,
              amountCents: b.amountCents,
              status: b.status as unknown as PrismaBetStatus,
              cashoutMultiplier: b.cashoutMultiplier,
              payoutCents: b.payoutCents,
              autoCashout: b.autoCashout,
            },
            update: {
              status: b.status as unknown as PrismaBetStatus,
              cashoutMultiplier: b.cashoutMultiplier,
              payoutCents: b.payoutCents,
            },
          });
        }

        await this.outboxService.saveToOutbox(tx, bet.id, 'bet.placed', {
          playerId,
          amountCents: Number(amountCents),
          roundId: round.id,
          betId: bet.id,
        });
      });

      // Metrics: bet colocado
      this.metrics.betsTotal.inc();
      this.metrics.betAmountTotal.inc(Number(bet.amountCents));
      this.metrics.activePlayers.set(round.activeBets.length);

      // Emitir para WebSocket
      this.gateway.emitBetPlaced({
        id: bet.id,
        playerId: bet.playerId,
        playerName: bet.playerName,
        amountCents: bet.amountCents.toString(),
        status: bet.status,
        cashoutMultiplier: null,
        payoutCents: null,
      });

      return bet;
    } catch (err) {
      if (err instanceof RoundNotInBettingPhaseError) {
        throw new BadRequestException('Round is not in betting phase');
      }
      if (err instanceof PlayerAlreadyBetError) {
        throw new BadRequestException('You already placed a bet in this round');
      }
      if (err instanceof InvalidBetAmountError) {
        throw new BadRequestException(err.message);
      }
      throw err;
    }
  }

  async cashout(playerId: string): Promise<Bet> {
    const round = this.gameEngine.getCurrentRound();
    if (!round) {
      throw new BadRequestException('No active round');
    }

    try {
      const multiplier = this.gameEngine.getCurrentMultiplier();
      const bet = round.cashout(playerId, multiplier);

      // Persistir round + salvar no outbox na mesma transacao (garante atomicidade)
      await this.prisma.$transaction(async (tx) => {
        await tx.round.update({
          where: { id: round.id },
          data: {
            status: round.status as unknown as PrismaRoundStatus,
            crashPoint: round.crashPoint,
            startedAt: round.startedAt,
            crashedAt: round.crashedAt,
          },
        });

        for (const b of round.allBets) {
          await tx.bet.upsert({
            where: { id: b.id },
            create: {
              id: b.id,
              roundId: b.roundId,
              playerId: b.playerId,
              playerName: b.playerName,
              amountCents: b.amountCents,
              status: b.status as unknown as PrismaBetStatus,
              cashoutMultiplier: b.cashoutMultiplier,
              payoutCents: b.payoutCents,
              autoCashout: b.autoCashout,
            },
            update: {
              status: b.status as unknown as PrismaBetStatus,
              cashoutMultiplier: b.cashoutMultiplier,
              payoutCents: b.payoutCents,
            },
          });
        }

        await this.outboxService.saveToOutbox(tx, bet.id, 'bet.won', {
          playerId,
          amountCents: Number(bet.payoutCents!),
          roundId: round.id,
          betId: bet.id,
        });
      });

      // Metrics: cashout
      this.metrics.cashoutsTotal.inc();
      if (bet.payoutCents) {
        this.metrics.cashoutAmountTotal.inc(Number(bet.payoutCents));
      }

      // Emitir para WebSocket
      this.gateway.emitCashout({
        id: bet.id,
        playerId: bet.playerId,
        playerName: bet.playerName,
        amountCents: bet.amountCents.toString(),
        status: bet.status,
        cashoutMultiplier: bet.cashoutMultiplier,
        payoutCents: bet.payoutCents?.toString() ?? null,
      });

      return bet;
    } catch (err) {
      if (err instanceof RoundNotInRunningPhaseError) {
        throw new BadRequestException('Round is not in running phase');
      }
      if (err instanceof BetNotFoundError) {
        throw new BadRequestException(err.message);
      }
      throw err;
    }
  }

  getCurrentRound(): {
    round: Round | null;
    multiplier: number;
  } {
    const round = this.gameEngine.getCurrentRound();
    return {
      round,
      multiplier: this.gameEngine.getCurrentMultiplier(),
    };
  }

  async getRoundHistory(
    page: number,
    limit: number,
  ): Promise<{ rounds: Round[]; total: number }> {
    return this.roundRepository.findHistory(page, limit);
  }

  async getPlayerBets(
    playerId: string,
    page: number,
    limit: number,
  ): Promise<{ bets: Bet[]; total: number }> {
    return this.betRepository.findByPlayer(playerId, page, limit);
  }

  async getLeaderboard(
    period: 'day' | 'week' | 'all',
    limit: number,
  ): Promise<Array<{ playerName: string; playerId: string; totalProfit: bigint; totalBets: number }>> {
    return this.betRepository.getLeaderboard(period, limit);
  }

  async verifyRound(
    roundId: string,
  ): Promise<{ crashPoint: number; hash: string; previousHash: string | null }> {
    const round = await this.roundRepository.findById(roundId);
    if (!round) {
      throw new NotFoundException('Round not found');
    }

    if (round.status !== RoundStatus.CRASHED) {
      throw new BadRequestException('Round has not finished yet');
    }

    const verification = ProvablyFairService.verify(round.hash);

    return {
      crashPoint: verification.crashPoint,
      hash: verification.hash,
      previousHash: round.previousHash,
    };
  }
}
