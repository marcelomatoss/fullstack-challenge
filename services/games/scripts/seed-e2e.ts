/**
 * Seed determinístico para testes E2E.
 *
 * Gera uma sequência previsível de rodadas com crash points conhecidos,
 * permitindo testar cenários específicos.
 *
 * Uso: bun run scripts/seed-e2e.ts
 */

import { createHash, createHmac } from 'crypto';

const HOUSE_EDGE = 0.04;
const SALT = 'crash-game-salt';

// Seed fixa para reprodutibilidade
const DETERMINISTIC_SEED = 'e2e-test-seed-deterministic-2024';

function calculateCrashPoint(hash: string): number {
  const hmac = createHmac('sha256', hash).update(SALT).digest('hex');
  const h = parseInt(hmac.slice(0, 13), 16);
  const e = 2 ** 52;
  return Math.max(1, Math.floor(((1 - HOUSE_EDGE) * e) / (e - h) * 100) / 100);
}

function generateHashChain(seed: string, count: number): string[] {
  const chain: string[] = [];
  let current = seed;
  for (let i = 0; i < count; i++) {
    current = createHash('sha256').update(current).digest('hex');
    chain.push(current);
  }
  return chain.reverse();
}

// Gerar 20 rounds com crash points conhecidos
const chain = generateHashChain(DETERMINISTIC_SEED, 20);

console.log('=== E2E Test Seed Data ===');
console.log(`Seed: ${DETERMINISTIC_SEED}`);
console.log(`Salt: ${SALT}`);
console.log(`House Edge: ${HOUSE_EDGE * 100}%`);
console.log('');
console.log('Round | Hash (first 16)    | Crash Point');
console.log('------+--------------------+------------');

const rounds = chain.map((hash, i) => {
  const crashPoint = calculateCrashPoint(hash);
  console.log(`  ${String(i + 1).padStart(3)} | ${hash.slice(0, 16)}... | ${crashPoint.toFixed(2)}x`);
  return { round: i + 1, hash, crashPoint };
});

console.log('');
console.log('Notable rounds for test scenarios:');
const lowCrash = rounds.find(r => r.crashPoint < 1.5);
const midCrash = rounds.find(r => r.crashPoint >= 2 && r.crashPoint <= 3);
const highCrash = rounds.find(r => r.crashPoint >= 10);

if (lowCrash) console.log(`  Low crash (< 1.5x):  Round ${lowCrash.round} → ${lowCrash.crashPoint}x`);
if (midCrash) console.log(`  Mid crash (2-3x):    Round ${midCrash.round} → ${midCrash.crashPoint}x`);
if (highCrash) console.log(`  High crash (>= 10x): Round ${highCrash.round} → ${highCrash.crashPoint}x`);

// Export for use in test fixtures
console.log('');
console.log('JSON fixture:');
console.log(JSON.stringify({
  seed: DETERMINISTIC_SEED,
  salt: SALT,
  rounds: rounds.map(r => ({ hash: r.hash, crashPoint: r.crashPoint })),
}, null, 2));
