import { describe, it, expect } from 'bun:test';
import { Round, RoundStatus } from '../../src/domain/entities/round.entity';
import { BetStatus } from '../../src/domain/entities/bet.entity';
import { RoundNotInBettingPhaseError } from '../../src/domain/errors/round-not-in-betting-phase.error';
import { RoundNotInRunningPhaseError } from '../../src/domain/errors/round-not-in-running-phase.error';
import { PlayerAlreadyBetError } from '../../src/domain/errors/player-already-bet.error';
import { BetNotFoundError } from '../../src/domain/errors/bet-not-found.error';
import { InvalidBetAmountError } from '../../src/domain/errors/invalid-bet-amount.error';

function createRound(overrides: Partial<ConstructorParameters<typeof Round>[0]> = {}): Round {
  return new Round({
    crashPoint: 2.5,
    seed: 'test-seed',
    hash: 'test-hash',
    previousHash: null,
    ...overrides,
  });
}

describe('Round Entity', () => {
  describe('creation', () => {
    it('should create a round in WAITING status by default', () => {
      const round = createRound();

      expect(round.status).toBe(RoundStatus.WAITING);
      expect(round.crashPoint).toBe(2.5);
      expect(round.seed).toBe('test-seed');
      expect(round.hash).toBe('test-hash');
      expect(round.previousHash).toBeNull();
      expect(round.startedAt).toBeNull();
      expect(round.crashedAt).toBeNull();
    });

    it('should generate a unique id if not provided', () => {
      const r1 = createRound();
      const r2 = createRound();
      expect(r1.id).toBeTruthy();
      expect(r1.id).not.toBe(r2.id);
    });

    it('should use the static create factory method', () => {
      const round = Round.create(3.0, 'seed', 'hash', 'prev-hash');

      expect(round.status).toBe(RoundStatus.WAITING);
      expect(round.crashPoint).toBe(3.0);
      expect(round.previousHash).toBe('prev-hash');
    });

    it('should load existing bets from constructor', () => {
      const { Bet } = require('../../src/domain/entities/bet.entity');
      const bet = new Bet({
        roundId: 'r1',
        playerId: 'p1',
        playerName: 'Alice',
        amountCents: 500n,
        status: BetStatus.PLACED,
      });

      const round = createRound({ bets: [bet] });

      expect(round.allBets).toHaveLength(1);
      expect(round.getBet('p1')).toBe(bet);
    });
  });

  describe('status transitions', () => {
    it('should transition WAITING -> BETTING', () => {
      const round = createRound();
      round.startBetting();
      expect(round.status).toBe(RoundStatus.BETTING);
    });

    it('should transition BETTING -> RUNNING', () => {
      const round = createRound();
      round.startBetting();
      round.startRound();
      expect(round.status).toBe(RoundStatus.RUNNING);
      expect(round.startedAt).toBeInstanceOf(Date);
    });

    it('should transition RUNNING -> CRASHED', () => {
      const round = createRound();
      round.startBetting();
      round.startRound();
      round.crash();
      expect(round.status).toBe(RoundStatus.CRASHED);
      expect(round.crashedAt).toBeInstanceOf(Date);
    });

    it('should complete full lifecycle: WAITING -> BETTING -> RUNNING -> CRASHED', () => {
      const round = createRound();

      expect(round.status).toBe(RoundStatus.WAITING);
      round.startBetting();
      expect(round.status).toBe(RoundStatus.BETTING);
      round.startRound();
      expect(round.status).toBe(RoundStatus.RUNNING);
      round.crash();
      expect(round.status).toBe(RoundStatus.CRASHED);
    });

    it('should throw when transitioning WAITING -> RUNNING (skipping BETTING)', () => {
      const round = createRound();
      expect(() => round.startRound()).toThrow('Cannot start round from status WAITING');
    });

    it('should throw when transitioning WAITING -> CRASHED', () => {
      const round = createRound();
      expect(() => round.crash()).toThrow('Cannot crash from status WAITING');
    });

    it('should throw when transitioning BETTING -> CRASHED (skipping RUNNING)', () => {
      const round = createRound();
      round.startBetting();
      expect(() => round.crash()).toThrow('Cannot crash from status BETTING');
    });

    it('should throw when starting betting from RUNNING', () => {
      const round = createRound();
      round.startBetting();
      round.startRound();
      expect(() => round.startBetting()).toThrow('Cannot start betting from status RUNNING');
    });

    it('should throw when starting betting from CRASHED', () => {
      const round = createRound();
      round.startBetting();
      round.startRound();
      round.crash();
      expect(() => round.startBetting()).toThrow('Cannot start betting from status CRASHED');
    });

    it('should throw when starting round from CRASHED', () => {
      const round = createRound();
      round.startBetting();
      round.startRound();
      round.crash();
      expect(() => round.startRound()).toThrow('Cannot start round from status CRASHED');
    });
  });

  describe('placeBet()', () => {
    it('should place a bet during BETTING phase', () => {
      const round = createRound();
      round.startBetting();

      const bet = round.placeBet('player-1', 'Alice', 500n);

      expect(bet).toBeTruthy();
      expect(bet.playerId).toBe('player-1');
      expect(bet.playerName).toBe('Alice');
      expect(bet.amountCents).toBe(500n);
      expect(bet.status).toBe(BetStatus.PENDING);
    });

    it('should store the bet and retrieve it via getBet()', () => {
      const round = createRound();
      round.startBetting();

      const bet = round.placeBet('player-1', 'Alice', 1000n);

      expect(round.getBet('player-1')).toBe(bet);
    });

    it('should accept bet with autoCashout', () => {
      const round = createRound();
      round.startBetting();

      const bet = round.placeBet('player-1', 'Alice', 1000n, 2.0);

      expect(bet.autoCashout).toBe(2.0);
    });

    it('should reject bet outside BETTING phase (WAITING)', () => {
      const round = createRound();
      expect(() => round.placeBet('p1', 'Alice', 500n)).toThrow(RoundNotInBettingPhaseError);
    });

    it('should reject bet outside BETTING phase (RUNNING)', () => {
      const round = createRound();
      round.startBetting();
      round.startRound();
      expect(() => round.placeBet('p1', 'Alice', 500n)).toThrow(RoundNotInBettingPhaseError);
    });

    it('should reject bet outside BETTING phase (CRASHED)', () => {
      const round = createRound();
      round.startBetting();
      round.startRound();
      round.crash();
      expect(() => round.placeBet('p1', 'Alice', 500n)).toThrow(RoundNotInBettingPhaseError);
    });

    it('should reject duplicate bet from same player', () => {
      const round = createRound();
      round.startBetting();
      round.placeBet('player-1', 'Alice', 500n);

      expect(() => round.placeBet('player-1', 'Alice', 1000n)).toThrow(PlayerAlreadyBetError);
    });

    it('should allow bets from different players', () => {
      const round = createRound();
      round.startBetting();
      round.placeBet('player-1', 'Alice', 500n);
      round.placeBet('player-2', 'Bob', 1000n);

      expect(round.allBets).toHaveLength(2);
    });

    it('should reject bet below minimum (100 cents)', () => {
      const round = createRound();
      round.startBetting();

      expect(() => round.placeBet('p1', 'Alice', 99n)).toThrow(InvalidBetAmountError);
    });

    it('should accept bet at exact minimum (100 cents)', () => {
      const round = createRound();
      round.startBetting();

      const bet = round.placeBet('p1', 'Alice', 100n);
      expect(bet.amountCents).toBe(100n);
    });

    it('should reject bet above maximum (100000 cents)', () => {
      const round = createRound();
      round.startBetting();

      expect(() => round.placeBet('p1', 'Alice', 100001n)).toThrow(InvalidBetAmountError);
    });

    it('should accept bet at exact maximum (100000 cents)', () => {
      const round = createRound();
      round.startBetting();

      const bet = round.placeBet('p1', 'Alice', 100000n);
      expect(bet.amountCents).toBe(100000n);
    });

    it('should reject bet of 0 cents', () => {
      const round = createRound();
      round.startBetting();

      expect(() => round.placeBet('p1', 'Alice', 0n)).toThrow(InvalidBetAmountError);
    });
  });

  describe('cashout()', () => {
    function createRunningRoundWithBet(): Round {
      const round = createRound();
      round.startBetting();
      const bet = round.placeBet('player-1', 'Alice', 1000n);
      bet.confirm(); // PENDING -> PLACED
      round.startRound();
      return round;
    }

    it('should cashout a bet during RUNNING phase', () => {
      const round = createRunningRoundWithBet();

      const bet = round.cashout('player-1', 2.5);

      expect(bet.status).toBe(BetStatus.CASHED_OUT);
      expect(bet.cashoutMultiplier).toBe(2.5);
      expect(bet.payoutCents).toBe(2500n);
    });

    it('should reject cashout outside RUNNING phase (BETTING)', () => {
      const round = createRound();
      round.startBetting();
      const bet = round.placeBet('player-1', 'Alice', 1000n);
      bet.confirm();

      expect(() => round.cashout('player-1', 2.0)).toThrow(RoundNotInRunningPhaseError);
    });

    it('should reject cashout outside RUNNING phase (WAITING)', () => {
      const round = createRound();
      expect(() => round.cashout('player-1', 2.0)).toThrow(RoundNotInRunningPhaseError);
    });

    it('should reject cashout if player has no bet', () => {
      const round = createRunningRoundWithBet();

      expect(() => round.cashout('unknown-player', 2.0)).toThrow(BetNotFoundError);
    });

    it('should reject cashout if bet is already cashed out', () => {
      const round = createRunningRoundWithBet();
      round.cashout('player-1', 2.0);

      expect(() => round.cashout('player-1', 3.0)).toThrow(BetNotFoundError);
    });

    it('should reject cashout if bet is still PENDING (not confirmed)', () => {
      const round = createRound();
      round.startBetting();
      round.placeBet('player-1', 'Alice', 1000n); // stays PENDING
      round.startRound();

      expect(() => round.cashout('player-1', 2.0)).toThrow(BetNotFoundError);
    });
  });

  describe('crash()', () => {
    it('should mark all active (PLACED) bets as LOST', () => {
      const round = createRound();
      round.startBetting();
      const bet1 = round.placeBet('p1', 'Alice', 500n);
      const bet2 = round.placeBet('p2', 'Bob', 1000n);
      bet1.confirm();
      bet2.confirm();
      round.startRound();

      round.crash();

      expect(bet1.status).toBe(BetStatus.LOST);
      expect(bet2.status).toBe(BetStatus.LOST);
    });

    it('should not affect already cashed out bets', () => {
      const round = createRound();
      round.startBetting();
      const bet1 = round.placeBet('p1', 'Alice', 500n);
      const bet2 = round.placeBet('p2', 'Bob', 1000n);
      bet1.confirm();
      bet2.confirm();
      round.startRound();

      round.cashout('p1', 2.0); // cashout before crash

      round.crash();

      expect(bet1.status).toBe(BetStatus.CASHED_OUT);
      expect(bet1.payoutCents).toBe(1000n);
      expect(bet2.status).toBe(BetStatus.LOST);
    });

    it('should not affect PENDING bets (they are not PLACED)', () => {
      const round = createRound();
      round.startBetting();
      const bet = round.placeBet('p1', 'Alice', 500n);
      // bet stays PENDING (not confirmed)
      round.startRound();

      round.crash();

      // PENDING bets are not touched by crash() because they aren't PLACED
      expect(bet.status).toBe(BetStatus.PENDING);
    });
  });

  describe('activeBets and allBets getters', () => {
    it('should return empty arrays when no bets', () => {
      const round = createRound();
      expect(round.activeBets).toHaveLength(0);
      expect(round.allBets).toHaveLength(0);
    });

    it('should return only PLACED bets as activeBets', () => {
      const round = createRound();
      round.startBetting();
      const bet1 = round.placeBet('p1', 'Alice', 500n);
      const bet2 = round.placeBet('p2', 'Bob', 1000n);
      bet1.confirm(); // PLACED
      // bet2 stays PENDING

      expect(round.activeBets).toHaveLength(1);
      expect(round.activeBets[0].playerId).toBe('p1');
      expect(round.allBets).toHaveLength(2);
    });

    it('should exclude CASHED_OUT and LOST from activeBets', () => {
      const round = createRound();
      round.startBetting();
      const bet1 = round.placeBet('p1', 'Alice', 500n);
      const bet2 = round.placeBet('p2', 'Bob', 1000n);
      const bet3 = round.placeBet('p3', 'Charlie', 750n);
      bet1.confirm();
      bet2.confirm();
      bet3.confirm();
      round.startRound();

      round.cashout('p1', 2.0); // CASHED_OUT

      expect(round.activeBets).toHaveLength(2); // p2 and p3 still PLACED

      round.crash(); // p2 and p3 become LOST

      expect(round.activeBets).toHaveLength(0);
      expect(round.allBets).toHaveLength(3);
    });
  });

  describe('getBet()', () => {
    it('should return null for unknown player', () => {
      const round = createRound();
      expect(round.getBet('unknown')).toBeNull();
    });

    it('should return the bet for a known player', () => {
      const round = createRound();
      round.startBetting();
      const bet = round.placeBet('p1', 'Alice', 500n);

      expect(round.getBet('p1')).toBe(bet);
    });
  });
});
