import { randomUUID } from 'crypto';

export enum BetStatus {
  PENDING = 'PENDING',
  PLACED = 'PLACED',
  CASHED_OUT = 'CASHED_OUT',
  LOST = 'LOST',
}

export class Bet {
  readonly id: string;
  readonly roundId: string;
  readonly playerId: string;
  readonly playerName: string;
  readonly amountCents: bigint;
  private _status: BetStatus;
  private _cashoutMultiplier: number | null;
  private _payoutCents: bigint | null;
  readonly autoCashout: number | null;
  readonly createdAt: Date;

  constructor(params: {
    id?: string;
    roundId: string;
    playerId: string;
    playerName: string;
    amountCents: bigint;
    status?: BetStatus;
    cashoutMultiplier?: number | null;
    payoutCents?: bigint | null;
    autoCashout?: number | null;
    createdAt?: Date;
  }) {
    this.id = params.id ?? randomUUID();
    this.roundId = params.roundId;
    this.playerId = params.playerId;
    this.playerName = params.playerName;
    this.amountCents = params.amountCents;
    this._status = params.status ?? BetStatus.PENDING;
    this._cashoutMultiplier = params.cashoutMultiplier ?? null;
    this._payoutCents = params.payoutCents ?? null;
    this.autoCashout = params.autoCashout ?? null;
    this.createdAt = params.createdAt ?? new Date();
  }

  get status(): BetStatus {
    return this._status;
  }

  get cashoutMultiplier(): number | null {
    return this._cashoutMultiplier;
  }

  get payoutCents(): bigint | null {
    return this._payoutCents;
  }

  /** PENDING -> PLACED (wallet debited successfully) */
  confirm(): void {
    if (this._status !== BetStatus.PENDING) {
      throw new Error(`Cannot confirm bet in status ${this._status}`);
    }
    this._status = BetStatus.PLACED;
  }

  /** PLACED -> CASHED_OUT */
  cashout(multiplier: number): void {
    if (this._status !== BetStatus.PLACED) {
      throw new Error(`Cannot cashout bet in status ${this._status}`);
    }
    this._cashoutMultiplier = multiplier;
    this._payoutCents = BigInt(Math.floor(Number(this.amountCents) * multiplier));
    this._status = BetStatus.CASHED_OUT;
  }

  /** PLACED -> LOST */
  lose(): void {
    if (this._status !== BetStatus.PLACED) {
      throw new Error(`Cannot mark bet as lost in status ${this._status}`);
    }
    this._status = BetStatus.LOST;
  }
}
