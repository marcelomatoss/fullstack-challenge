import { describe, it, expect } from 'bun:test';
import { Bet, BetStatus } from '../../src/domain/entities/bet.entity';

function createBet(overrides: Partial<ConstructorParameters<typeof Bet>[0]> = {}): Bet {
  return new Bet({
    roundId: 'round-1',
    playerId: 'player-1',
    playerName: 'Alice',
    amountCents: 1000n,
    ...overrides,
  });
}

describe('Bet Entity', () => {
  describe('creation', () => {
    it('should create a bet with PENDING status by default', () => {
      const bet = createBet();

      expect(bet.status).toBe(BetStatus.PENDING);
      expect(bet.roundId).toBe('round-1');
      expect(bet.playerId).toBe('player-1');
      expect(bet.playerName).toBe('Alice');
      expect(bet.amountCents).toBe(1000n);
      expect(bet.cashoutMultiplier).toBeNull();
      expect(bet.payoutCents).toBeNull();
    });

    it('should generate a unique id if not provided', () => {
      const bet1 = createBet();
      const bet2 = createBet();

      expect(bet1.id).toBeTruthy();
      expect(bet2.id).toBeTruthy();
      expect(bet1.id).not.toBe(bet2.id);
    });

    it('should use provided id when given', () => {
      const bet = createBet({ id: 'custom-id' });
      expect(bet.id).toBe('custom-id');
    });

    it('should store autoCashout when provided', () => {
      const bet = createBet({ autoCashout: 2.5 });
      expect(bet.autoCashout).toBe(2.5);
    });

    it('should default autoCashout to null', () => {
      const bet = createBet();
      expect(bet.autoCashout).toBeNull();
    });
  });

  describe('confirm()', () => {
    it('should transition from PENDING to PLACED', () => {
      const bet = createBet();
      expect(bet.status).toBe(BetStatus.PENDING);

      bet.confirm();

      expect(bet.status).toBe(BetStatus.PLACED);
    });

    it('should throw when confirming a bet not in PENDING status', () => {
      const bet = createBet();
      bet.confirm(); // PENDING -> PLACED

      expect(() => bet.confirm()).toThrow('Cannot confirm bet in status PLACED');
    });

    it('should throw when confirming a CASHED_OUT bet', () => {
      const bet = createBet();
      bet.confirm();
      bet.cashout(2.0);

      expect(() => bet.confirm()).toThrow('Cannot confirm bet in status CASHED_OUT');
    });

    it('should throw when confirming a LOST bet', () => {
      const bet = createBet();
      bet.confirm();
      bet.lose();

      expect(() => bet.confirm()).toThrow('Cannot confirm bet in status LOST');
    });
  });

  describe('cashout()', () => {
    it('should transition from PLACED to CASHED_OUT', () => {
      const bet = createBet();
      bet.confirm();

      bet.cashout(2.5);

      expect(bet.status).toBe(BetStatus.CASHED_OUT);
    });

    it('should calculate payout correctly: 1000 cents * 2.5x = 2500 cents', () => {
      const bet = createBet({ amountCents: 1000n });
      bet.confirm();

      bet.cashout(2.5);

      expect(bet.cashoutMultiplier).toBe(2.5);
      expect(bet.payoutCents).toBe(2500n);
    });

    it('should calculate payout correctly: 500 cents * 1.0x = 500 cents', () => {
      const bet = createBet({ amountCents: 500n });
      bet.confirm();

      bet.cashout(1.0);

      expect(bet.cashoutMultiplier).toBe(1.0);
      expect(bet.payoutCents).toBe(500n);
    });

    it('should use Math.floor for non-integer multipliers (rounds DOWN to cents)', () => {
      // 1000 * 1.37 = 1370.0 (exact)
      const bet1 = createBet({ amountCents: 1000n });
      bet1.confirm();
      bet1.cashout(1.37);
      expect(bet1.payoutCents).toBe(1370n);

      // 333 * 1.37 = 456.21 -> floor = 456
      const bet2 = createBet({ amountCents: 333n, playerId: 'p2' });
      bet2.confirm();
      bet2.cashout(1.37);
      expect(bet2.payoutCents).toBe(456n);
    });

    it('should handle large multipliers', () => {
      const bet = createBet({ amountCents: 100n });
      bet.confirm();

      bet.cashout(100.0);

      expect(bet.payoutCents).toBe(10000n);
    });

    it('should throw when cashing out a bet not in PLACED status', () => {
      const bet = createBet();

      expect(() => bet.cashout(2.0)).toThrow('Cannot cashout bet in status PENDING');
    });

    it('should throw when cashing out an already CASHED_OUT bet', () => {
      const bet = createBet();
      bet.confirm();
      bet.cashout(1.5);

      expect(() => bet.cashout(2.0)).toThrow('Cannot cashout bet in status CASHED_OUT');
    });

    it('should throw when cashing out a LOST bet', () => {
      const bet = createBet();
      bet.confirm();
      bet.lose();

      expect(() => bet.cashout(2.0)).toThrow('Cannot cashout bet in status LOST');
    });
  });

  describe('lose()', () => {
    it('should transition from PLACED to LOST', () => {
      const bet = createBet();
      bet.confirm();

      bet.lose();

      expect(bet.status).toBe(BetStatus.LOST);
    });

    it('should throw when losing a bet not in PLACED status', () => {
      const bet = createBet();

      expect(() => bet.lose()).toThrow('Cannot mark bet as lost in status PENDING');
    });

    it('should throw when losing an already CASHED_OUT bet', () => {
      const bet = createBet();
      bet.confirm();
      bet.cashout(2.0);

      expect(() => bet.lose()).toThrow('Cannot mark bet as lost in status CASHED_OUT');
    });

    it('should throw when losing an already LOST bet', () => {
      const bet = createBet();
      bet.confirm();
      bet.lose();

      expect(() => bet.lose()).toThrow('Cannot mark bet as lost in status LOST');
    });
  });
});
