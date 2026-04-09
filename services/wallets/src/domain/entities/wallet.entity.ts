import { InsufficientFundsError } from '../errors/insufficient-funds.error';

export class Wallet {
  readonly id: string;
  readonly playerId: string;
  private _balanceCents: bigint;
  readonly createdAt: Date;
  updatedAt: Date;

  constructor(props: {
    id: string;
    playerId: string;
    balanceCents: bigint;
    createdAt: Date;
    updatedAt: Date;
  }) {
    this.id = props.id;
    this.playerId = props.playerId;
    this._balanceCents = props.balanceCents;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get balanceCents(): bigint {
    return this._balanceCents;
  }

  credit(amountCents: bigint): void {
    if (amountCents <= 0n) {
      throw new InsufficientFundsError('Credit amount must be positive');
    }
    this._balanceCents += amountCents;
    this.updatedAt = new Date();
  }

  debit(amountCents: bigint): void {
    if (amountCents <= 0n) {
      throw new InsufficientFundsError('Debit amount must be positive');
    }
    if (this._balanceCents < amountCents) {
      throw new InsufficientFundsError(
        `Insufficient funds: have ${this._balanceCents}, need ${amountCents}`,
      );
    }
    this._balanceCents -= amountCents;
    this.updatedAt = new Date();
  }

  static create(playerId: string, initialBalanceCents: bigint = 0n): Wallet {
    return new Wallet({
      id: crypto.randomUUID(),
      playerId,
      balanceCents: initialBalanceCents,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
}
