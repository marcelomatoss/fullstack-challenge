import { Inject, Injectable, Logger } from '@nestjs/common';
import type { IWalletRepository } from '../../domain/repositories/wallet.repository';
import { WALLET_REPOSITORY } from '../../domain/repositories/wallet.repository';
import { Wallet } from '../../domain/entities/wallet.entity';
import { WalletAlreadyExistsError } from '../../domain/errors/wallet-already-exists.error';
import { WalletNotFoundError } from '../../domain/errors/wallet-not-found.error';
import { WalletResponseDto } from '../dtos/wallet-response.dto';
import { MetricsService } from '../../infrastructure/metrics/metrics.service';

const INITIAL_BALANCE_CENTS = 10000n; // $100.00 for testing

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    @Inject(WALLET_REPOSITORY)
    private readonly walletRepository: IWalletRepository,
    private readonly metrics: MetricsService,
  ) {}

  async createWallet(playerId: string): Promise<WalletResponseDto> {
    const existing = await this.walletRepository.findByPlayerId(playerId);
    if (existing) {
      throw new WalletAlreadyExistsError(playerId);
    }

    const wallet = Wallet.create(playerId, INITIAL_BALANCE_CENTS);
    const saved = await this.walletRepository.save(wallet);
    this.logger.log(`Wallet created for player ${playerId} with balance ${INITIAL_BALANCE_CENTS}`);
    return WalletResponseDto.fromEntity(saved);
  }

  async getWallet(playerId: string): Promise<WalletResponseDto> {
    const wallet = await this.walletRepository.findByPlayerId(playerId);
    if (!wallet) {
      throw new WalletNotFoundError(playerId);
    }
    return WalletResponseDto.fromEntity(wallet);
  }

  async debit(
    playerId: string,
    amountCents: bigint,
    referenceId: string,
  ): Promise<WalletResponseDto> {
    const start = Date.now();
    const wallet = await this.walletRepository.findByPlayerId(playerId);
    if (!wallet) {
      throw new WalletNotFoundError(playerId);
    }

    // Domain validation
    wallet.debit(amountCents);

    // Persist atomically with transaction record
    const updated = await this.walletRepository.debitWithTransaction(
      wallet.id,
      amountCents,
      referenceId,
      `Debit ${amountCents} cents`,
    );

    // Metrics
    this.metrics.transactionsTotal.inc({ type: 'debit' });
    this.metrics.transactionAmountTotal.inc({ type: 'debit' }, Number(amountCents));
    this.metrics.balanceOperationDuration.observe({ operation: 'debit' }, Date.now() - start);

    this.logger.log(
      `Debited ${amountCents} cents from player ${playerId} (ref: ${referenceId})`,
    );
    return WalletResponseDto.fromEntity(updated);
  }

  async credit(
    playerId: string,
    amountCents: bigint,
    referenceId: string,
  ): Promise<WalletResponseDto> {
    const start = Date.now();
    const wallet = await this.walletRepository.findByPlayerId(playerId);
    if (!wallet) {
      throw new WalletNotFoundError(playerId);
    }

    // Domain validation
    wallet.credit(amountCents);

    // Persist atomically with transaction record
    const updated = await this.walletRepository.creditWithTransaction(
      wallet.id,
      amountCents,
      referenceId,
      `Credit ${amountCents} cents`,
    );

    // Metrics
    this.metrics.transactionsTotal.inc({ type: 'credit' });
    this.metrics.transactionAmountTotal.inc({ type: 'credit' }, Number(amountCents));
    this.metrics.balanceOperationDuration.observe({ operation: 'credit' }, Date.now() - start);

    this.logger.log(
      `Credited ${amountCents} cents to player ${playerId} (ref: ${referenceId})`,
    );
    return WalletResponseDto.fromEntity(updated);
  }
}
