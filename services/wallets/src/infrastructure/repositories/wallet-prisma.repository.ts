import { Injectable, Logger } from '@nestjs/common';
import type { IWalletRepository } from '../../domain/repositories/wallet.repository';
import { Wallet } from '../../domain/entities/wallet.entity';
import { PrismaService } from '../database/prisma.service';
import { InsufficientFundsError } from '../../domain/errors/insufficient-funds.error';

@Injectable()
export class WalletPrismaRepository implements IWalletRepository {
  private readonly logger = new Logger(WalletPrismaRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  private toDomain(record: {
    id: string;
    playerId: string;
    balanceCents: bigint;
    createdAt: Date;
    updatedAt: Date;
  }): Wallet {
    return new Wallet({
      id: record.id,
      playerId: record.playerId,
      balanceCents: record.balanceCents,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  async findByPlayerId(playerId: string): Promise<Wallet | null> {
    const record = await this.prisma.wallet.findUnique({
      where: { playerId },
    });
    return record ? this.toDomain(record) : null;
  }

  async save(wallet: Wallet): Promise<Wallet> {
    const record = await this.prisma.wallet.create({
      data: {
        id: wallet.id,
        playerId: wallet.playerId,
        balanceCents: wallet.balanceCents,
        createdAt: wallet.createdAt,
        updatedAt: wallet.updatedAt,
      },
    });
    return this.toDomain(record);
  }

  async updateBalance(walletId: string, newBalanceCents: bigint): Promise<Wallet> {
    const record = await this.prisma.wallet.update({
      where: { id: walletId },
      data: { balanceCents: newBalanceCents },
    });
    return this.toDomain(record);
  }

  async debitWithTransaction(
    walletId: string,
    amountCents: bigint,
    referenceId: string,
    description?: string,
  ): Promise<Wallet> {
    const result = await this.prisma.$transaction(async (tx) => {
      // Check for idempotency - if transaction with this referenceId already exists, return current wallet
      const existingTx = await tx.transaction.findUnique({
        where: { referenceId },
      });
      if (existingTx) {
        this.logger.warn(`Duplicate debit reference: ${referenceId}`);
        const wallet = await tx.wallet.findUniqueOrThrow({
          where: { id: walletId },
        });
        return wallet;
      }

      // Atomically decrement balance and verify it doesn't go negative
      const wallet = await tx.wallet.update({
        where: { id: walletId },
        data: {
          balanceCents: { decrement: amountCents },
        },
      });

      // Verify balance didn't go negative
      if (wallet.balanceCents < 0n) {
        throw new InsufficientFundsError(
          `Insufficient funds: balance would be ${wallet.balanceCents}`,
        );
      }

      // Record the transaction
      await tx.transaction.create({
        data: {
          walletId,
          type: 'DEBIT',
          amountCents,
          referenceId,
          description,
        },
      });

      return wallet;
    });

    return this.toDomain(result);
  }

  async creditWithTransaction(
    walletId: string,
    amountCents: bigint,
    referenceId: string,
    description?: string,
  ): Promise<Wallet> {
    const result = await this.prisma.$transaction(async (tx) => {
      // Check for idempotency
      const existingTx = await tx.transaction.findUnique({
        where: { referenceId },
      });
      if (existingTx) {
        this.logger.warn(`Duplicate credit reference: ${referenceId}`);
        const wallet = await tx.wallet.findUniqueOrThrow({
          where: { id: walletId },
        });
        return wallet;
      }

      // Atomically increment balance
      const wallet = await tx.wallet.update({
        where: { id: walletId },
        data: {
          balanceCents: { increment: amountCents },
        },
      });

      // Record the transaction
      await tx.transaction.create({
        data: {
          walletId,
          type: 'CREDIT',
          amountCents,
          referenceId,
          description,
        },
      });

      return wallet;
    });

    return this.toDomain(result);
  }
}
