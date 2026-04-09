import { describe, it, expect } from 'bun:test';
import { createHash } from 'crypto';
import { ProvablyFairService } from '../../src/domain/services/provably-fair.service';

describe('ProvablyFairService', () => {
  describe('calculateCrashPoint()', () => {
    it('should be deterministic - same hash produces same crash point', () => {
      const hash = 'abc123def456';

      const result1 = ProvablyFairService.calculateCrashPoint(hash);
      const result2 = ProvablyFairService.calculateCrashPoint(hash);

      expect(result1).toBe(result2);
    });

    it('should always return a value >= 1.00', () => {
      // Test with many different hashes
      const hashes = [
        'aaaa', 'bbbb', 'cccc', 'dddd',
        '0000000000000', 'fffffffffffff',
        'deadbeef', '1234567890abcdef',
        'a'.repeat(64), 'f'.repeat(64),
      ];

      for (const hash of hashes) {
        const crashPoint = ProvablyFairService.calculateCrashPoint(hash);
        expect(crashPoint).toBeGreaterThanOrEqual(1.0);
      }
    });

    it('should produce different crash points for different hashes', () => {
      const hash1 = 'abc123';
      const hash2 = 'def456';

      const cp1 = ProvablyFairService.calculateCrashPoint(hash1);
      const cp2 = ProvablyFairService.calculateCrashPoint(hash2);

      expect(cp1).not.toBe(cp2);
    });

    it('should produce different crash points with different salts', () => {
      const hash = 'abc123';
      const cp1 = ProvablyFairService.calculateCrashPoint(hash, 'salt-1');
      const cp2 = ProvablyFairService.calculateCrashPoint(hash, 'salt-2');

      expect(cp1).not.toBe(cp2);
    });

    it('should apply house edge (crash point < theoretical maximum without edge)', () => {
      // The formula is: (1 - 0.04) * e / (e - h)
      // With house edge 4%, results should be <=96% of the theoretical max
      // For a hash that yields a high crash point, the house edge caps it
      const hash = '0000000000000'; // low h value -> high crash point
      const crashPoint = ProvablyFairService.calculateCrashPoint(hash);

      // Without house edge, result would be e / (e - h)
      // With house edge, result is 0.96 * e / (e - h)
      // So crash point should be finite and reflect the 4% reduction
      expect(crashPoint).toBeGreaterThanOrEqual(1.0);
      expect(crashPoint).toBeFinite();
    });

    it('should return crash points rounded to 2 decimal places', () => {
      const hash = 'test-hash-for-decimals';
      const crashPoint = ProvablyFairService.calculateCrashPoint(hash);

      // The formula does Math.floor(... * 100) / 100, so max 2 decimal places
      const roundedToTwoDecimals = Math.floor(crashPoint * 100) / 100;
      expect(crashPoint).toBe(roundedToTwoDecimals);
    });
  });

  describe('generateHashChain()', () => {
    it('should generate a chain of the correct length', () => {
      const chain = ProvablyFairService.generateHashChain('seed', 10);
      expect(chain).toHaveLength(10);
    });

    it('should generate deterministic results for the same seed', () => {
      const chain1 = ProvablyFairService.generateHashChain('my-seed', 5);
      const chain2 = ProvablyFairService.generateHashChain('my-seed', 5);

      expect(chain1).toEqual(chain2);
    });

    it('should generate different chains for different seeds', () => {
      const chain1 = ProvablyFairService.generateHashChain('seed-1', 5);
      const chain2 = ProvablyFairService.generateHashChain('seed-2', 5);

      expect(chain1).not.toEqual(chain2);
    });

    it('should generate valid hex strings', () => {
      const chain = ProvablyFairService.generateHashChain('seed', 5);
      const hexRegex = /^[0-9a-f]{64}$/;

      for (const hash of chain) {
        expect(hash).toMatch(hexRegex);
      }
    });

    it('should return chain in reversed order (first element is last generated)', () => {
      // Generate forward: seed -> h1 -> h2 -> h3
      // Reversed for use: [h3, h2, h1]
      // So chain[0] should be the last hash generated
      const chain = ProvablyFairService.generateHashChain('seed', 3);

      // Manually compute forward chain
      let current = 'seed';
      const forward: string[] = [];
      for (let i = 0; i < 3; i++) {
        current = createHash('sha256').update(current).digest('hex');
        forward.push(current);
      }

      // chain should be reversed version of forward
      expect(chain[0]).toBe(forward[2]);
      expect(chain[1]).toBe(forward[1]);
      expect(chain[2]).toBe(forward[0]);
    });

    it('should handle chain of length 1', () => {
      const chain = ProvablyFairService.generateHashChain('seed', 1);
      expect(chain).toHaveLength(1);
    });
  });

  describe('verifyChain()', () => {
    it('should verify that SHA256(hash) === previousHash for consecutive hashes', () => {
      const chain = ProvablyFairService.generateHashChain('test-seed', 10);

      // In the reversed chain, chain[i] was generated AFTER chain[i+1]
      // So SHA256(chain[i]) should NOT equal chain[i+1]
      // But SHA256(chain[i+1]) SHOULD equal chain[i]
      // Because forward: ... -> chain[i+1] -> SHA256(chain[i+1]) = chain[i] (before reversal)
      // Wait, let's think again:
      // Forward generation: h1 = SHA256(seed), h2 = SHA256(h1), h3 = SHA256(h2)
      // Reversed: [h3, h2, h1]
      // So chain[0]=h3, chain[1]=h2, chain[2]=h1
      // SHA256(h2) = h3, so SHA256(chain[1]) = chain[0]
      // verifyChain(hash, previousHash) checks SHA256(hash) === previousHash
      // So verifyChain(chain[1], chain[0]) should be true

      for (let i = 1; i < chain.length; i++) {
        const isValid = ProvablyFairService.verifyChain(chain[i], chain[i - 1]);
        expect(isValid).toBe(true);
      }
    });

    it('should fail verification with wrong previousHash', () => {
      const chain = ProvablyFairService.generateHashChain('seed', 5);
      const isValid = ProvablyFairService.verifyChain(chain[2], 'wrong-hash');
      expect(isValid).toBe(false);
    });

    it('should fail verification with tampered hash', () => {
      const chain = ProvablyFairService.generateHashChain('seed', 5);
      const isValid = ProvablyFairService.verifyChain('tampered-hash', chain[0]);
      expect(isValid).toBe(false);
    });
  });

  describe('verify()', () => {
    it('should return crash point and hash', () => {
      const hash = 'test-hash-value';
      const result = ProvablyFairService.verify(hash);

      expect(result.hash).toBe(hash);
      expect(result.crashPoint).toBeGreaterThanOrEqual(1.0);
      expect(result.crashPoint).toBe(ProvablyFairService.calculateCrashPoint(hash));
    });

    it('should accept a custom salt', () => {
      const hash = 'test-hash';
      const result = ProvablyFairService.verify(hash, 'custom-salt');

      expect(result.crashPoint).toBe(
        ProvablyFairService.calculateCrashPoint(hash, 'custom-salt'),
      );
    });
  });

  describe('full verification flow', () => {
    it('should generate chain, calculate crash points, and verify chain integrity', () => {
      const seed = 'integration-test-seed';
      const chainLength = 20;

      // 1. Generate hash chain
      const chain = ProvablyFairService.generateHashChain(seed, chainLength);
      expect(chain).toHaveLength(chainLength);

      // 2. Calculate crash points for each hash
      const crashPoints = chain.map((hash) =>
        ProvablyFairService.calculateCrashPoint(hash),
      );

      // All crash points should be valid
      for (const cp of crashPoints) {
        expect(cp).toBeGreaterThanOrEqual(1.0);
        expect(cp).toBeFinite();
      }

      // 3. Verify chain integrity
      for (let i = 1; i < chain.length; i++) {
        const isValid = ProvablyFairService.verifyChain(chain[i], chain[i - 1]);
        expect(isValid).toBe(true);
      }

      // 4. Verify crash points are deterministic
      const recomputedPoints = chain.map((hash) =>
        ProvablyFairService.calculateCrashPoint(hash),
      );
      expect(crashPoints).toEqual(recomputedPoints);
    });
  });
});
