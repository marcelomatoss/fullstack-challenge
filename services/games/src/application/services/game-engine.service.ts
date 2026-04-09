import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { Round, RoundStatus } from '../../domain/entities/round.entity';
import { BetStatus } from '../../domain/entities/bet.entity';
import { ProvablyFairService } from '../../domain/services/provably-fair.service';
import type { IRoundRepository } from '../../domain/repositories/round.repository';
import { ROUND_REPOSITORY } from '../../domain/repositories/round.repository';
import { GameGateway, BetDto } from '../../infrastructure/websocket/game.gateway';
import { RabbitMQService } from '../../infrastructure/messaging/rabbitmq.service';
import { OutboxService } from '../../infrastructure/messaging/outbox.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { MetricsService } from '../../infrastructure/metrics/metrics.service';
import { RoundStatus as PrismaRoundStatus, BetStatus as PrismaBetStatus } from '@prisma/client';

@Injectable()
export class GameEngineService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GameEngineService.name);

  private currentRound: Round | null = null;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private roundStartTime: number = 0;
  private currentMultiplier: number = 1.0;
  private running = false;

  // Hash chain para rounds futuros
  private hashChain: string[] = [];
  private hashIndex = 0;
  private previousHash: string | null = null;

  private readonly bettingWindowMs: number;
  private readonly tickIntervalMs: number;

  constructor(
    @Inject(ROUND_REPOSITORY)
    private readonly roundRepository: IRoundRepository,
    private readonly gateway: GameGateway,
    private readonly rabbitMQ: RabbitMQService,
    private readonly outboxService: OutboxService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly metrics: MetricsService,
  ) {
    this.bettingWindowMs = this.configService.get<number>('BETTING_WINDOW_MS', 10000);
    this.tickIntervalMs = this.configService.get<number>('TICK_INTERVAL_MS', 100);
  }

  async onModuleInit(): Promise<void> {
    // Usar seed determinística se configurada (para testes E2E)
    const deterministicSeed = this.configService.get<string>('GAME_SEED');
    const seed = deterministicSeed || randomBytes(32).toString('hex');
    if (deterministicSeed) {
      this.logger.warn('Using deterministic seed for E2E testing');
    }
    this.hashChain = ProvablyFairService.generateHashChain(seed, 1000);
    this.hashIndex = 0;

    // Delay para esperar conexoes WebSocket
    setTimeout(() => {
      this.running = true;
      this.startGameLoop();
    }, 3000);
  }

  onModuleDestroy(): void {
    this.running = false;
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
    }
  }

  getCurrentRound(): Round | null {
    return this.currentRound;
  }

  getCurrentMultiplier(): number {
    return this.currentMultiplier;
  }

  private async startGameLoop(): Promise<void> {
    while (this.running) {
      try {
        await this.runRound();
      } catch (err) {
        this.logger.error(`Game loop error: ${err}`);
        await this.sleep(5000);
      }
    }
  }

  private async runRound(): Promise<void> {
    // 1. Criar nova round
    const hash = this.getNextHash();
    const crashPoint = ProvablyFairService.calculateCrashPoint(hash);

    this.currentRound = Round.create(crashPoint, hash, hash, this.previousHash);
    this.previousHash = hash;

    await this.roundRepository.save(this.currentRound);
    this.logger.log(
      `Round ${this.currentRound.id} created - crash point: ${crashPoint}x`,
    );

    // Metrics: nova round
    this.metrics.roundsTotal.inc();

    // 2. Fase de apostas
    this.currentRound.startBetting();
    await this.roundRepository.update(this.currentRound);

    this.gateway.emitRoundStart({
      id: this.currentRound.id,
      status: this.currentRound.status,
      hash: this.currentRound.hash,
      bets: [],
    });

    // Esperar janela de apostas
    await this.sleep(this.bettingWindowMs);

    if (!this.running) return;

    // 3. Fechar apostas e iniciar
    this.gateway.emitBettingClosed();
    this.currentRound.startRound();
    await this.roundRepository.update(this.currentRound);

    // 4. Loop do multiplicador
    this.roundStartTime = Date.now();
    this.currentMultiplier = 1.0;

    await new Promise<void>((resolve) => {
      this.tickInterval = setInterval(() => {
        if (!this.running || !this.currentRound) {
          if (this.tickInterval) clearInterval(this.tickInterval);
          resolve();
          return;
        }

        const elapsed = Date.now() - this.roundStartTime;
        this.currentMultiplier =
          Math.floor(Math.pow(Math.E, 0.00006 * elapsed) * 100) / 100;

        // Verificar auto-cashouts
        this.processAutoCashouts();

        // Metrics: atualizar multiplicador atual
        this.metrics.currentMultiplier.set(this.currentMultiplier);

        // Emitir tick
        this.gateway.emitMultiplierUpdate(this.currentMultiplier);

        // Verificar crash
        if (this.currentMultiplier >= this.currentRound.crashPoint) {
          if (this.tickInterval) clearInterval(this.tickInterval);
          resolve();
        }
      }, this.tickIntervalMs);
    });

    if (!this.running || !this.currentRound) return;

    // Metrics: duracdo da round em segundos
    const roundDurationSec = (Date.now() - this.roundStartTime) / 1000;
    this.metrics.roundDuration.observe(roundDurationSec);
    this.metrics.currentMultiplier.set(0);
    this.metrics.activePlayers.set(0);

    // 5. CRASH
    this.currentRound.crash();
    await this.roundRepository.update(this.currentRound);

    this.gateway.emitCrash(this.currentRound.crashPoint, this.currentRound.hash);

    // 6. Emitir resultado
    const bets = this.currentRound.allBets.map((b) => this.toBetDto(b));
    this.gateway.emitRoundResult({
      roundId: this.currentRound.id,
      crashPoint: this.currentRound.crashPoint,
      hash: this.currentRound.hash,
      bets,
    });

    this.logger.log(
      `Round ${this.currentRound.id} crashed at ${this.currentRound.crashPoint}x`,
    );

    // 7. Esperar antes da proxima round
    await this.sleep(5000);
  }

  private processAutoCashouts(): void {
    if (!this.currentRound) return;

    for (const bet of this.currentRound.activeBets) {
      if (
        bet.autoCashout !== null &&
        bet.autoCashout > 0 &&
        this.currentMultiplier >= bet.autoCashout
      ) {
        try {
          this.currentRound.cashout(bet.playerId, bet.autoCashout);

          // Salvar no outbox transacionalmente (round update + outbox message)
          const roundId = this.currentRound.id;
          const round = this.currentRound;
          this.prisma.$transaction(async (tx) => {
            await tx.round.update({
              where: { id: roundId },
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
              playerId: bet.playerId,
              amountCents: Number(bet.payoutCents!),
              roundId,
              betId: bet.id,
            });
          }).catch((err) => {
            this.logger.error(`Failed to save auto-cashout to outbox: ${err}`);
          });

          this.gateway.emitCashout(this.toBetDto(bet));
        } catch (err) {
          this.logger.error(`Auto-cashout error for player ${bet.playerId}: ${err}`);
        }
      }
    }
  }

  private getNextHash(): string {
    if (this.hashIndex >= this.hashChain.length) {
      // Regenerar chain
      const seed = randomBytes(32).toString('hex');
      this.hashChain = ProvablyFairService.generateHashChain(seed, 1000);
      this.hashIndex = 0;
    }
    return this.hashChain[this.hashIndex++];
  }

  private toBetDto(bet: {
    id: string;
    playerId: string;
    playerName: string;
    amountCents: bigint;
    status: BetStatus;
    cashoutMultiplier: number | null;
    payoutCents: bigint | null;
  }): BetDto {
    return {
      id: bet.id,
      playerId: bet.playerId,
      playerName: bet.playerName,
      amountCents: bet.amountCents.toString(),
      status: bet.status,
      cashoutMultiplier: bet.cashoutMultiplier,
      payoutCents: bet.payoutCents?.toString() ?? null,
    };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
