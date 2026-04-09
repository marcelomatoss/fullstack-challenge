import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Gauge, Registry, collectDefaultMetrics } from 'prom-client';

@Injectable()
export class MetricsService {
  readonly registry: Registry;

  // Game metrics
  readonly roundsTotal: Counter;
  readonly betsTotal: Counter;
  readonly betAmountTotal: Counter;
  readonly cashoutsTotal: Counter;
  readonly cashoutAmountTotal: Counter;
  readonly currentMultiplier: Gauge;
  readonly activePlayers: Gauge;
  readonly roundDuration: Histogram;
  readonly wsLatency: Histogram;

  constructor() {
    this.registry = new Registry();
    collectDefaultMetrics({ register: this.registry });

    this.roundsTotal = new Counter({
      name: 'crash_rounds_total',
      help: 'Total number of rounds played',
      registers: [this.registry],
    });

    this.betsTotal = new Counter({
      name: 'crash_bets_total',
      help: 'Total number of bets placed',
      registers: [this.registry],
    });

    this.betAmountTotal = new Counter({
      name: 'crash_bet_amount_cents_total',
      help: 'Total amount bet in cents',
      registers: [this.registry],
    });

    this.cashoutsTotal = new Counter({
      name: 'crash_cashouts_total',
      help: 'Total number of cashouts',
      registers: [this.registry],
    });

    this.cashoutAmountTotal = new Counter({
      name: 'crash_cashout_amount_cents_total',
      help: 'Total amount cashed out in cents',
      registers: [this.registry],
    });

    this.currentMultiplier = new Gauge({
      name: 'crash_current_multiplier',
      help: 'Current round multiplier',
      registers: [this.registry],
    });

    this.activePlayers = new Gauge({
      name: 'crash_active_players',
      help: 'Number of active players with bets',
      registers: [this.registry],
    });

    this.roundDuration = new Histogram({
      name: 'crash_round_duration_seconds',
      help: 'Duration of rounds in seconds',
      buckets: [1, 2, 5, 10, 20, 30, 60, 120],
      registers: [this.registry],
    });

    this.wsLatency = new Histogram({
      name: 'crash_ws_event_latency_ms',
      help: 'WebSocket event latency in milliseconds',
      buckets: [1, 5, 10, 25, 50, 100, 250],
      registers: [this.registry],
    });
  }
}
