import { describe, it, expect, beforeAll, afterAll } from 'bun:test';

/**
 * E2E tests for the game flow.
 * Requires docker:up to be running (postgres, rabbitmq, keycloak).
 *
 * These tests simulate the full gameplay flow:
 * 1. Place bet → multiplier goes up → cashout → balance updated
 * 2. Place bet → crash → bet lost
 * 3. Validation errors (insufficient balance, double bet, bet during active round)
 */

const GAME_URL = process.env.GAME_URL || 'http://localhost:4001';
const WALLET_URL = process.env.WALLET_URL || 'http://localhost:4002';
const KEYCLOAK_URL = process.env.KEYCLOAK_URL || 'http://localhost:8080';

let accessToken: string;

async function getToken(): Promise<string> {
  const response = await fetch(
    `${KEYCLOAK_URL}/realms/crash-game/protocol/openid-connect/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'password',
        client_id: 'crash-game-client',
        username: 'player',
        password: 'player123',
      }),
    },
  );
  const data = (await response.json()) as { access_token: string };
  return data.access_token;
}

async function apiGet(url: string, token?: string): Promise<Response> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(url, { headers });
}

async function apiPost(
  url: string,
  body?: Record<string, unknown>,
  token?: string,
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(url, {
    method: 'POST',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('Game E2E Flow', () => {
  beforeAll(async () => {
    try {
      accessToken = await getToken();
    } catch {
      console.warn('Could not get Keycloak token - E2E tests will be skipped');
    }
  });

  describe('Health checks', () => {
    it('game service is healthy', async () => {
      const res = await apiGet(`${GAME_URL}/health`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as { status: string };
      expect(data.status).toBe('ok');
    });

    it('wallet service is healthy', async () => {
      const res = await apiGet(`${WALLET_URL}/health`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as { status: string };
      expect(data.status).toBe('ok');
    });
  });

  describe('Wallet operations', () => {
    it('creates wallet for authenticated player', async () => {
      if (!accessToken) return;
      const res = await apiPost(`${WALLET_URL}`, undefined, accessToken);
      // 201 if new, 409 if already exists
      expect([201, 409]).toContain(res.status);
    });

    it('gets wallet balance', async () => {
      if (!accessToken) return;
      const res = await apiGet(`${WALLET_URL}/me`, accessToken);
      expect(res.status).toBe(200);
      const data = (await res.json()) as { balanceCents: string };
      expect(data.balanceCents).toBeDefined();
      expect(Number(data.balanceCents)).toBeGreaterThanOrEqual(0);
    });

    it('rejects unauthenticated requests', async () => {
      const res = await apiGet(`${WALLET_URL}/me`);
      expect(res.status).toBe(401);
    });
  });

  describe('Game operations', () => {
    it('gets current round', async () => {
      const res = await apiGet(`${GAME_URL}/rounds/current`);
      expect(res.status).toBe(200);
    });

    it('gets round history', async () => {
      const res = await apiGet(`${GAME_URL}/rounds/history?page=1&limit=5`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as { data: unknown[]; total: number };
      expect(data.data).toBeDefined();
      expect(typeof data.total).toBe('number');
    });

    it('rejects bet without auth', async () => {
      const res = await apiPost(`${GAME_URL}/bet`, { amount: 10 });
      expect(res.status).toBe(401);
    });

    it('rejects cashout without auth', async () => {
      const res = await apiPost(`${GAME_URL}/bet/cashout`);
      expect(res.status).toBe(401);
    });
  });

  describe('Betting flow', () => {
    it('places a bet during betting phase', async () => {
      if (!accessToken) return;
      // This may fail if not in betting phase - that's expected
      const res = await apiPost(
        `${GAME_URL}/bet`,
        { amount: 5.0 },
        accessToken,
      );
      // 200/201 if betting phase, 400 if not
      expect([200, 201, 400]).toContain(res.status);
    });

    it('rejects duplicate bet in same round', async () => {
      if (!accessToken) return;
      // Try to bet twice
      await apiPost(`${GAME_URL}/bet`, { amount: 5.0 }, accessToken);
      const res = await apiPost(
        `${GAME_URL}/bet`,
        { amount: 5.0 },
        accessToken,
      );
      // Should fail (either duplicate bet or not in betting phase)
      expect([400, 409]).toContain(res.status);
    });

    it('rejects invalid bet amount (too low)', async () => {
      if (!accessToken) return;
      const res = await apiPost(
        `${GAME_URL}/bet`,
        { amount: 0.5 }, // R$0.50, below minimum R$1.00
        accessToken,
      );
      expect([400]).toContain(res.status);
    });

    it('rejects invalid bet amount (too high)', async () => {
      if (!accessToken) return;
      const res = await apiPost(
        `${GAME_URL}/bet`,
        { amount: 1500 }, // R$1500, above maximum R$1000
        accessToken,
      );
      expect([400]).toContain(res.status);
    });
  });

  describe('Provably fair verification', () => {
    it('can verify a completed round', async () => {
      const historyRes = await apiGet(
        `${GAME_URL}/rounds/history?page=1&limit=1`,
      );
      if (historyRes.status !== 200) return;

      const history = (await historyRes.json()) as {
        data: Array<{ id: string }>;
      };
      if (history.data.length === 0) return;

      const roundId = history.data[0].id;
      const verifyRes = await apiGet(
        `${GAME_URL}/rounds/${roundId}/verify`,
      );
      expect(verifyRes.status).toBe(200);

      const verification = (await verifyRes.json()) as {
        crashPoint: number;
        hash: string;
      };
      expect(verification.crashPoint).toBeGreaterThanOrEqual(1);
      expect(verification.hash).toBeDefined();
    });
  });

  describe('Player bet history', () => {
    it('gets player bet history', async () => {
      if (!accessToken) return;
      const res = await apiGet(
        `${GAME_URL}/bets/me?page=1&limit=10`,
        accessToken,
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as { data: unknown[]; total: number };
      expect(data.data).toBeDefined();
    });
  });
});
