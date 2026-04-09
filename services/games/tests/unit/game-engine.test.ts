import { describe, it, expect } from 'bun:test';

/**
 * Test the multiplier formula used by GameEngineService.
 * Formula: Math.floor(Math.pow(Math.E, 0.00006 * elapsed) * 100) / 100
 */
function calculateMultiplier(elapsedMs: number): number {
  return Math.floor(Math.pow(Math.E, 0.00006 * elapsedMs) * 100) / 100;
}

describe('Game Engine - Multiplier Formula', () => {
  it('should return 1.00 at t=0ms', () => {
    const multiplier = calculateMultiplier(0);
    expect(multiplier).toBe(1.0);
  });

  it('should increase over time', () => {
    const m1 = calculateMultiplier(0);
    const m2 = calculateMultiplier(5000);
    const m3 = calculateMultiplier(10000);
    const m4 = calculateMultiplier(30000);

    expect(m2).toBeGreaterThan(m1);
    expect(m3).toBeGreaterThan(m2);
    expect(m4).toBeGreaterThan(m3);
  });

  it('should follow exponential growth pattern', () => {
    // At 10 seconds: e^(0.00006 * 10000) = e^0.6 ≈ 1.8221
    const m10s = calculateMultiplier(10000);
    expect(m10s).toBe(Math.floor(Math.pow(Math.E, 0.6) * 100) / 100);
    expect(m10s).toBe(1.82);
  });

  it('should be floored to 2 decimal places', () => {
    // Verify the floor behavior: result should have at most 2 decimal digits
    for (const t of [1000, 2500, 7777, 15000, 25000]) {
      const multiplier = calculateMultiplier(t);
      // Multiplied by 100 should be an integer (no extra decimals)
      const scaled = Math.round(multiplier * 100);
      expect(Math.abs(multiplier * 100 - scaled)).toBeLessThan(0.0001);
    }
  });

  it('should reach approximately 2x around 11.55 seconds', () => {
    // e^(0.00006 * t) = 2 => t = ln(2) / 0.00006 ≈ 11552ms
    const m = calculateMultiplier(11552);
    expect(m).toBeGreaterThanOrEqual(1.99);
    expect(m).toBeLessThanOrEqual(2.01);
  });

  it('should handle very large elapsed times', () => {
    // At 60 seconds: e^(0.00006 * 60000) = e^3.6 ≈ 36.60
    const m60s = calculateMultiplier(60000);
    expect(m60s).toBe(Math.floor(Math.pow(Math.E, 3.6) * 100) / 100);
    expect(m60s).toBeGreaterThan(36);
  });

  it('should return exactly 1.00 for very small elapsed times', () => {
    // e^(0.00006 * 1) = 1.00006 -> floor to 1.00
    const m = calculateMultiplier(1);
    expect(m).toBe(1.0);
  });
});
