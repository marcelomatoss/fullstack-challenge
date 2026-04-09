import { Injectable, Logger } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { RabbitMQService } from '../../infrastructure/messaging/rabbitmq.service';
import { InboxService } from '../../infrastructure/messaging/inbox.service';
import { OutboxService } from '../../infrastructure/messaging/outbox.service';
import { InsufficientFundsError } from '../../domain/errors/insufficient-funds.error';
import { WalletNotFoundError } from '../../domain/errors/wallet-not-found.error';
import { MetricsService } from '../../infrastructure/metrics/metrics.service';

interface BetPlacedEvent {
  playerId: string;
  betId: string;
  amountCents: number;
  roundId: string;
  messageId?: string;
}

interface BetWonEvent {
  playerId: string;
  betId: string;
  amountCents: number;
  multiplier: number;
  roundId: string;
  messageId?: string;
}

interface BetLostEvent {
  playerId: string;
  betId: string;
  roundId: string;
  messageId?: string;
}

@Injectable()
export class WalletEventHandler {
  private readonly logger = new Logger(WalletEventHandler.name);

  constructor(
    private readonly walletService: WalletService,
    private readonly rabbitMQService: RabbitMQService,
    private readonly inboxService: InboxService,
    private readonly outboxService: OutboxService,
    private readonly metrics: MetricsService,
  ) {}

  async handleBetPlaced(event: BetPlacedEvent): Promise<void> {
    this.logger.log(
      `Processing bet.placed: player=${event.playerId}, bet=${event.betId}, amount=${event.amountCents}`,
    );

    // Deduplicacao via Inbox
    if (event.messageId) {
      const duplicate = await this.inboxService.isDuplicate(event.messageId);
      if (duplicate) {
        this.logger.warn(`Mensagem duplicada ignorada: ${event.messageId}`);
        return;
      }
    }

    try {
      const referenceId = `bet-debit-${event.betId}`;
      await this.walletService.debit(
        event.playerId,
        BigInt(event.amountCents),
        referenceId,
      );

      // Salva resposta no outbox ao inves de publicar diretamente
      await this.outboxService.saveToOutboxDirect(
        event.betId,
        'wallet.debited',
        {
          playerId: event.playerId,
          betId: event.betId,
          amountCents: event.amountCents,
          roundId: event.roundId,
          referenceId,
        },
      );

      // Marca mensagem como processada no inbox
      if (event.messageId) {
        await this.inboxService.markProcessed(event.messageId, 'bet.placed');
      }

      this.logger.log(`Debit successful for bet ${event.betId}`);
    } catch (error) {
      if (
        error instanceof InsufficientFundsError ||
        error instanceof WalletNotFoundError
      ) {
        // Salva falha no outbox ao inves de publicar diretamente
        await this.outboxService.saveToOutboxDirect(
          event.betId,
          'wallet.debit-failed',
          {
            playerId: event.playerId,
            betId: event.betId,
            roundId: event.roundId,
            reason: error.message,
          },
        );

        // Marca mensagem como processada mesmo em caso de falha de negocio
        if (event.messageId) {
          await this.inboxService.markProcessed(event.messageId, 'bet.placed');
        }

        this.metrics.failedTransactions.inc({ reason: error instanceof InsufficientFundsError ? 'insufficient_funds' : 'wallet_not_found' });
        this.logger.warn(`Debit failed for bet ${event.betId}: ${error.message}`);
      } else {
        this.logger.error(`Unexpected error processing bet.placed: ${error}`);
        throw error;
      }
    }
  }

  async handleBetWon(event: BetWonEvent): Promise<void> {
    this.logger.log(
      `Processing bet.won: player=${event.playerId}, bet=${event.betId}, multiplier=${event.multiplier}`,
    );

    // Deduplicacao via Inbox
    if (event.messageId) {
      const duplicate = await this.inboxService.isDuplicate(event.messageId);
      if (duplicate) {
        this.logger.warn(`Mensagem duplicada ignorada: ${event.messageId}`);
        return;
      }
    }

    try {
      const winAmountCents = Math.floor(event.amountCents * event.multiplier);
      const referenceId = `bet-win-${event.betId}`;
      await this.walletService.credit(
        event.playerId,
        BigInt(winAmountCents),
        referenceId,
      );

      // Salva resposta no outbox ao inves de publicar diretamente
      await this.outboxService.saveToOutboxDirect(
        event.betId,
        'wallet.credited',
        {
          playerId: event.playerId,
          betId: event.betId,
          amountCents: winAmountCents,
          multiplier: event.multiplier,
          roundId: event.roundId,
          referenceId,
        },
      );

      // Marca mensagem como processada no inbox
      if (event.messageId) {
        await this.inboxService.markProcessed(event.messageId, 'bet.won');
      }

      this.logger.log(`Credit successful for bet win ${event.betId}`);
    } catch (error) {
      this.logger.error(`Error processing bet.won: ${error}`);
      throw error;
    }
  }

  async handleBetLost(event: BetLostEvent): Promise<void> {
    // Deduplicacao via Inbox
    if (event.messageId) {
      const duplicate = await this.inboxService.isDuplicate(event.messageId);
      if (duplicate) {
        this.logger.warn(`Mensagem duplicada ignorada: ${event.messageId}`);
        return;
      }
      await this.inboxService.markProcessed(event.messageId, 'bet.lost');
    }

    // Nenhuma acao necessaria - fundos ja foram debitados no bet.placed
    this.logger.log(
      `Bet lost acknowledged: player=${event.playerId}, bet=${event.betId}`,
    );
  }
}
