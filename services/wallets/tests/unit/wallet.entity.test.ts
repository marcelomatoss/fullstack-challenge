import { describe, it, expect } from 'bun:test';
import { Wallet } from '../../src/domain/entities/wallet.entity';
import { InsufficientFundsError } from '../../src/domain/errors/insufficient-funds.error';

function makeWallet(overrides: Partial<{
  id: string;
  playerId: string;
  balanceCents: bigint;
  createdAt: Date;
  updatedAt: Date;
}> = {}): Wallet {
  return new Wallet({
    id: overrides.id ?? 'wallet-1',
    playerId: overrides.playerId ?? 'player-1',
    balanceCents: overrides.balanceCents ?? 0n,
    createdAt: overrides.createdAt ?? new Date('2025-01-01T00:00:00Z'),
    updatedAt: overrides.updatedAt ?? new Date('2025-01-01T00:00:00Z'),
  });
}

describe('Wallet Entity', () => {
  describe('credit', () => {
    it('can credit a positive amount', () => {
      const wallet = makeWallet({ balanceCents: 0n });

      expect(() => wallet.credit(100n)).not.toThrow();
    });

    it('credit updates balance correctly', () => {
      const wallet = makeWallet({ balanceCents: 500n });

      wallet.credit(300n);

      expect(wallet.balanceCents).toBe(800n);
    });

    it('credit with large amounts works (bigint precision)', () => {
      const wallet = makeWallet({ balanceCents: 0n });
      const largeAmount = 999_999_999_999n;

      wallet.credit(largeAmount);

      expect(wallet.balanceCents).toBe(999_999_999_999n);
    });

    it('credit rejects zero amount', () => {
      const wallet = makeWallet({ balanceCents: 100n });

      expect(() => wallet.credit(0n)).toThrow(InsufficientFundsError);
      expect(() => wallet.credit(0n)).toThrow('Credit amount must be positive');
    });

    it('credit rejects negative amount', () => {
      const wallet = makeWallet({ balanceCents: 100n });

      expect(() => wallet.credit(-50n)).toThrow(InsufficientFundsError);
      expect(() => wallet.credit(-50n)).toThrow('Credit amount must be positive');
    });

    it('multiple credits accumulate correctly', () => {
      const wallet = makeWallet({ balanceCents: 0n });

      wallet.credit(100n);
      wallet.credit(200n);
      wallet.credit(300n);

      expect(wallet.balanceCents).toBe(600n);
    });
  });

  describe('debit', () => {
    it('can debit when sufficient funds', () => {
      const wallet = makeWallet({ balanceCents: 1000n });

      expect(() => wallet.debit(500n)).not.toThrow();
    });

    it('debit updates balance correctly', () => {
      const wallet = makeWallet({ balanceCents: 1000n });

      wallet.debit(300n);

      expect(wallet.balanceCents).toBe(700n);
    });

    it('debit rejects insufficient funds (throws InsufficientFundsError)', () => {
      const wallet = makeWallet({ balanceCents: 100n });

      expect(() => wallet.debit(200n)).toThrow(InsufficientFundsError);
      expect(() => wallet.debit(200n)).toThrow('Insufficient funds: have 100, need 200');
    });

    it('debit rejects zero amount', () => {
      const wallet = makeWallet({ balanceCents: 100n });

      expect(() => wallet.debit(0n)).toThrow(InsufficientFundsError);
      expect(() => wallet.debit(0n)).toThrow('Debit amount must be positive');
    });

    it('debit rejects negative amount', () => {
      const wallet = makeWallet({ balanceCents: 100n });

      expect(() => wallet.debit(-50n)).toThrow(InsufficientFundsError);
      expect(() => wallet.debit(-50n)).toThrow('Debit amount must be positive');
    });

    it('debit exact balance to zero works', () => {
      const wallet = makeWallet({ balanceCents: 500n });

      wallet.debit(500n);

      expect(wallet.balanceCents).toBe(0n);
    });

    it('debit from zero balance throws error', () => {
      const wallet = makeWallet({ balanceCents: 0n });

      expect(() => wallet.debit(1n)).toThrow(InsufficientFundsError);
      expect(() => wallet.debit(1n)).toThrow('Insufficient funds: have 0, need 1');
    });

    it('cannot go negative (balance boundary test)', () => {
      const wallet = makeWallet({ balanceCents: 99n });

      expect(() => wallet.debit(100n)).toThrow(InsufficientFundsError);
      expect(wallet.balanceCents).toBe(99n);
    });
  });

  describe('monetary precision', () => {
    it('operations with bigint maintain exact precision (no floating point issues)', () => {
      const wallet = makeWallet({ balanceCents: 0n });

      // In floating point, 0.1 + 0.2 !== 0.3, but bigint is exact
      wallet.credit(10n); // 0.10
      wallet.credit(20n); // 0.20

      expect(wallet.balanceCents).toBe(30n); // exactly 0.30
    });

    it('large amounts: 999999999999n cents', () => {
      const wallet = makeWallet({ balanceCents: 999_999_999_999n });

      wallet.credit(1n);

      expect(wallet.balanceCents).toBe(1_000_000_000_000n);

      wallet.debit(1n);

      expect(wallet.balanceCents).toBe(999_999_999_999n);
    });

    it('sequential operations: credit 1000n, debit 500n, credit 250n = 750n', () => {
      const wallet = makeWallet({ balanceCents: 0n });

      wallet.credit(1000n);
      wallet.debit(500n);
      wallet.credit(250n);

      expect(wallet.balanceCents).toBe(750n);
    });

    it('verify no rounding occurs', () => {
      const wallet = makeWallet({ balanceCents: 0n });

      // Simulate many small operations
      for (let i = 0; i < 1000; i++) {
        wallet.credit(1n);
      }

      expect(wallet.balanceCents).toBe(1000n);

      for (let i = 0; i < 999; i++) {
        wallet.debit(1n);
      }

      expect(wallet.balanceCents).toBe(1n);
    });
  });

  describe('factory method (Wallet.create)', () => {
    it('generates unique UUID', () => {
      const wallet1 = Wallet.create('player-1');
      const wallet2 = Wallet.create('player-2');

      expect(wallet1.id).not.toBe(wallet2.id);
      // UUID v4 format: 8-4-4-4-12 hex chars
      expect(wallet1.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('creates with default balance = 0', () => {
      const wallet = Wallet.create('player-1');

      expect(wallet.balanceCents).toBe(0n);
    });

    it('creates with custom initial balance', () => {
      const wallet = Wallet.create('player-1', 5000n);

      expect(wallet.balanceCents).toBe(5000n);
    });

    it('sets playerId correctly', () => {
      const wallet = Wallet.create('player-abc');

      expect(wallet.playerId).toBe('player-abc');
    });

    it('sets createdAt and updatedAt to current time', () => {
      const before = new Date();
      const wallet = Wallet.create('player-1');
      const after = new Date();

      expect(wallet.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(wallet.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
      expect(wallet.updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(wallet.updatedAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe('update tracking', () => {
    it('updatedAt changes on credit', () => {
      const initialDate = new Date('2025-01-01T00:00:00Z');
      const wallet = makeWallet({ updatedAt: initialDate });

      wallet.credit(100n);

      expect(wallet.updatedAt.getTime()).toBeGreaterThan(initialDate.getTime());
    });

    it('updatedAt changes on debit', () => {
      const initialDate = new Date('2025-01-01T00:00:00Z');
      const wallet = makeWallet({ balanceCents: 1000n, updatedAt: initialDate });

      wallet.debit(100n);

      expect(wallet.updatedAt.getTime()).toBeGreaterThan(initialDate.getTime());
    });

    it('createdAt does not change on credit', () => {
      const createdAt = new Date('2025-01-01T00:00:00Z');
      const wallet = makeWallet({ createdAt });

      wallet.credit(100n);

      expect(wallet.createdAt).toBe(createdAt);
      expect(wallet.createdAt.getTime()).toBe(new Date('2025-01-01T00:00:00Z').getTime());
    });

    it('createdAt does not change on debit', () => {
      const createdAt = new Date('2025-01-01T00:00:00Z');
      const wallet = makeWallet({ balanceCents: 1000n, createdAt });

      wallet.debit(100n);

      expect(wallet.createdAt).toBe(createdAt);
      expect(wallet.createdAt.getTime()).toBe(new Date('2025-01-01T00:00:00Z').getTime());
    });
  });
});
