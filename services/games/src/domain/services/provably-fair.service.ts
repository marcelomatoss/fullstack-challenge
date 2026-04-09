import { createHmac, createHash } from 'crypto';

export class ProvablyFairService {
  private static readonly HOUSE_EDGE = 0.04; // 4% house edge

  /**
   * Generate a hash chain for a series of rounds.
   * Start with a random seed, hash it repeatedly.
   * Each hash becomes the seed for the previous round.
   * We generate forward but USE in reverse order.
   */
  static generateHashChain(initialSeed: string, count: number): string[] {
    const chain: string[] = [];
    let current = initialSeed;
    for (let i = 0; i < count; i++) {
      current = createHash('sha256').update(current).digest('hex');
      chain.push(current);
    }
    // Reverse so we use them in order (first element used for first round)
    return chain.reverse();
  }

  /**
   * Calculate crash point from a hash using HMAC.
   * Uses first 52 bits to determine the crash multiplier.
   */
  static calculateCrashPoint(hash: string, salt: string = 'crash-game-salt'): number {
    const hmac = createHmac('sha256', hash).update(salt).digest('hex');

    // Take first 13 hex chars (52 bits)
    const h = parseInt(hmac.slice(0, 13), 16);

    // e = 2^52
    const e = 2 ** 52;

    // Result = (1 - house_edge) * e / (e - h)
    const result = Math.max(
      1,
      Math.floor(((1 - this.HOUSE_EDGE) * e) / (e - h) * 100) / 100,
    );

    return result;
  }

  /**
   * Verify a crash point given the hash and salt.
   */
  static verify(
    hash: string,
    salt: string = 'crash-game-salt',
  ): { crashPoint: number; hash: string } {
    return {
      crashPoint: this.calculateCrashPoint(hash, salt),
      hash,
    };
  }

  /**
   * Verify hash chain integrity.
   * In our chain: SHA256(currentHash) === previousHash
   * Because we generated forward (seed -> h1 -> h2 -> h3...)
   * but use in reverse (round 1 = h3, round 2 = h2, round 3 = h1)
   * So for round N with hash_N, SHA256(hash_N) should equal the hash of round N-1.
   */
  static verifyChain(hash: string, previousHash: string): boolean {
    return createHash('sha256').update(hash).digest('hex') === previousHash;
  }
}
