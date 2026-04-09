import { Wallet } from '../entities/wallet.entity';

export interface IWalletRepository {
  findByPlayerId(playerId: string): Promise<Wallet | null>;
  save(wallet: Wallet): Promise<Wallet>;
  updateBalance(walletId: string, newBalanceCents: bigint): Promise<Wallet>;
  debitWithTransaction(
    walletId: string,
    amountCents: bigint,
    referenceId: string,
    description?: string,
  ): Promise<Wallet>;
  creditWithTransaction(
    walletId: string,
    amountCents: bigint,
    referenceId: string,
    description?: string,
  ): Promise<Wallet>;
}

export const WALLET_REPOSITORY = Symbol('IWalletRepository');
