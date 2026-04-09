import { randomUUID } from 'crypto';
import { Bet, BetStatus } from './bet.entity';
import { RoundNotInBettingPhaseError } from '../errors/round-not-in-betting-phase.error';
import { RoundNotInRunningPhaseError } from '../errors/round-not-in-running-phase.error';
import { PlayerAlreadyBetError } from '../errors/player-already-bet.error';
import { BetNotFoundError } from '../errors/bet-not-found.error';
import { InvalidBetAmountError } from '../errors/invalid-bet-amount.error';

export enum RoundStatus {
  WAITING = 'WAITING',
  BETTING = 'BETTING',
  RUNNING = 'RUNNING',
  CRASHED = 'CRASHED',
}

const MIN_BET_CENTS = 100n;
const MAX_BET_CENTS = 100000n;

export class Round {
  readonly id: string;
  private _status: RoundStatus;
  private _crashPoint: number;
  readonly seed: string;
  readonly hash: string;
  readonly previousHash: string | null;
  private _startedAt: Date | null;
  private _crashedAt: Date | null;
  readonly createdAt: Date;
  private _bets: Map<string, Bet>;

  constructor(params: {
    id?: string;
    status?: RoundStatus;
    crashPoint: number;
    seed: string;
    hash: string;
    previousHash: string | null;
    startedAt?: Date | null;
    crashedAt?: Date | null;
    createdAt?: Date;
    bets?: Bet[];
  }) {
    this.id = params.id ?? randomUUID();
    this._status = params.status ?? RoundStatus.WAITING;
    this._crashPoint = params.crashPoint;
    this.seed = params.seed;
    this.hash = params.hash;
    this.previousHash = params.previousHash;
    this._startedAt = params.startedAt ?? null;
    this._crashedAt = params.crashedAt ?? null;
    this.createdAt = params.createdAt ?? new Date();
    this._bets = new Map();
    if (params.bets) {
      for (const bet of params.bets) {
        this._bets.set(bet.playerId, bet);
      }
    }
  }

  get status(): RoundStatus {
    return this._status;
  }

  get crashPoint(): number {
    return this._crashPoint;
  }

  get startedAt(): Date | null {
    return this._startedAt;
  }

  get crashedAt(): Date | null {
    return this._crashedAt;
  }

  get activeBets(): Bet[] {
    return Array.from(this._bets.values()).filter(
      (b) => b.status === BetStatus.PLACED,
    );
  }

  get allBets(): Bet[] {
    return Array.from(this._bets.values());
  }

  getBet(playerId: string): Bet | null {
    return this._bets.get(playerId) ?? null;
  }

  /** WAITING -> BETTING */
  startBetting(): void {
    if (this._status !== RoundStatus.WAITING) {
      throw new Error(`Cannot start betting from status ${this._status}`);
    }
    this._status = RoundStatus.BETTING;
  }

  /** BETTING -> RUNNING */
  startRound(): void {
    if (this._status !== RoundStatus.BETTING) {
      throw new Error(`Cannot start round from status ${this._status}`);
    }
    this._status = RoundStatus.RUNNING;
    this._startedAt = new Date();
  }

  /** RUNNING -> CRASHED */
  crash(): void {
    if (this._status !== RoundStatus.RUNNING) {
      throw new Error(`Cannot crash from status ${this._status}`);
    }
    this._status = RoundStatus.CRASHED;
    this._crashedAt = new Date();

    // Mark all active bets as LOST
    for (const bet of this._bets.values()) {
      if (bet.status === BetStatus.PLACED) {
        bet.lose();
      }
    }
  }

  placeBet(
    playerId: string,
    playerName: string,
    amountCents: bigint,
    autoCashout?: number,
  ): Bet {
    if (this._status !== RoundStatus.BETTING) {
      throw new RoundNotInBettingPhaseError();
    }

    if (this._bets.has(playerId)) {
      throw new PlayerAlreadyBetError();
    }

    if (amountCents < MIN_BET_CENTS || amountCents > MAX_BET_CENTS) {
      throw new InvalidBetAmountError(
        `Bet amount must be between ${MIN_BET_CENTS} and ${MAX_BET_CENTS} cents`,
      );
    }

    const bet = new Bet({
      roundId: this.id,
      playerId,
      playerName,
      amountCents,
      autoCashout: autoCashout ?? null,
    });

    this._bets.set(playerId, bet);
    return bet;
  }

  cashout(playerId: string, currentMultiplier: number): Bet {
    if (this._status !== RoundStatus.RUNNING) {
      throw new RoundNotInRunningPhaseError();
    }

    const bet = this._bets.get(playerId);
    if (!bet) {
      throw new BetNotFoundError();
    }

    if (bet.status !== BetStatus.PLACED) {
      throw new BetNotFoundError('Bet is not active');
    }

    bet.cashout(currentMultiplier);
    return bet;
  }

  static create(
    crashPoint: number,
    seed: string,
    hash: string,
    previousHash: string | null,
  ): Round {
    return new Round({
      crashPoint,
      seed,
      hash,
      previousHash,
    });
  }
}
