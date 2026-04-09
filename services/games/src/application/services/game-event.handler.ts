import { Injectable, Logger, OnModuleInit, Inject } from '@nestjs/common';
import { RabbitMQService } from '../../infrastructure/messaging/rabbitmq.service';
import type { IRoundRepository } from '../../domain/repositories/round.repository';
import { ROUND_REPOSITORY } from '../../domain/repositories/round.repository';
import { GameEngineService } from './game-engine.service';

@Injectable()
export class GameEventHandler implements OnModuleInit {
  private readonly logger = new Logger(GameEventHandler.name);

  constructor(
    private readonly rabbitMQ: RabbitMQService,
    @Inject(ROUND_REPOSITORY)
    private readonly roundRepository: IRoundRepository,
    private readonly gameEngine: GameEngineService,
  ) {}

  onModuleInit(): void {
    // Registrar handlers para eventos do wallet
    this.rabbitMQ.registerHandler('wallet.debited', this.handleWalletDebited.bind(this));
    this.rabbitMQ.registerHandler('wallet.debit-failed', this.handleWalletDebitFailed.bind(this));

    this.logger.log('Game event handlers registered');
  }

  /**
   * Wallet debitou com sucesso -> confirmar bet (PENDING -> PLACED)
   */
  private async handleWalletDebited(msg: Record<string, unknown>): Promise<void> {
    const { roundId, betId, playerId } = msg as {
      roundId: string;
      betId: string;
      playerId: string;
    };

    this.logger.log(`Wallet debited for bet ${betId} in round ${roundId}`);

    const round = this.gameEngine.getCurrentRound();
    if (!round || round.id !== roundId) {
      this.logger.warn(`Round ${roundId} not found or not current`);
      return;
    }

    const bet = round.getBet(playerId as string);
    if (!bet || bet.id !== betId) {
      this.logger.warn(`Bet ${betId} not found in round ${roundId}`);
      return;
    }

    try {
      bet.confirm();
      await this.roundRepository.update(round);
      this.logger.log(`Bet ${betId} confirmed (PLACED)`);
    } catch (err) {
      this.logger.error(`Failed to confirm bet ${betId}: ${err}`);
    }
  }

  /**
   * Wallet falhou ao debitar -> rejeitar bet
   */
  private async handleWalletDebitFailed(msg: Record<string, unknown>): Promise<void> {
    const { roundId, betId, playerId, reason } = msg as {
      roundId: string;
      betId: string;
      playerId: string;
      reason: string;
    };

    this.logger.warn(
      `Wallet debit failed for bet ${betId} in round ${roundId}: ${reason}`,
    );

    // A bet fica em PENDING e nao participa da round
    // O jogador sera notificado via WebSocket no futuro
  }
}
