import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Gauge, Registry, collectDefaultMetrics } from 'prom-client';

@Injectable()
export class MetricsService {
  readonly registry: Registry;

  // Wallet metrics
  readonly transactionsTotal: Counter;
  readonly transactionAmountTotal: Counter;
  readonly balanceOperationDuration: Histogram;
  readonly activeWallets: Gauge;
  readonly failedTransactions: Counter;

  constructor() {
    this.registry = new Registry();
    collectDefaultMetrics({ register: this.registry });

    this.transactionsTotal = new Counter({
      name: 'wallet_transactions_total',
      help: 'Total number of wallet transactions',
      labelNames: ['type'] as const,
      registers: [this.registry],
    });

    this.transactionAmountTotal = new Counter({
      name: 'wallet_transaction_amount_cents_total',
      help: 'Total transaction amount in cents',
      labelNames: ['type'] as const,
      registers: [this.registry],
    });

    this.balanceOperationDuration = new Histogram({
      name: 'wallet_balance_operation_duration_ms',
      help: 'Duration of balance operations in milliseconds',
      labelNames: ['operation'] as const,
      buckets: [1, 5, 10, 25, 50, 100, 250, 500],
      registers: [this.registry],
    });

    this.activeWallets = new Gauge({
      name: 'wallet_active_count',
      help: 'Number of wallets that have been accessed',
      registers: [this.registry],
    });

    this.failedTransactions = new Counter({
      name: 'wallet_failed_transactions_total',
      help: 'Total number of failed wallet transactions',
      labelNames: ['reason'] as const,
      registers: [this.registry],
    });
  }
}
