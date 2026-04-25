import { calculatePAYE, calculateTransferDuty } from '../src/tax';

describe('calculatePAYE', () => {
  describe('bracket boundary verification — 2025/26 tax year', () => {
    it('returns zero tax for income below the primary rebate threshold', () => {
      // Primary rebate R17,235 ÷ 18% = ~R95,750 tax-free threshold
      const result = calculatePAYE(95_750);
      expect(result.annual).toBe(0);
    });

    it('calculates correctly in the 18% bracket', () => {
      // Income of R100,000: gross tax = (100,000 − 1) × 18% = R17,999.82
      // Less primary rebate R17,235 → annual PAYE ≈ R765
      const result = calculatePAYE(100_000);
      expect(result.annual).toBeCloseTo(765, 0);
      expect(result.marginalRate).toBe(0.18);
    });

    it('calculates correctly in the 26% bracket', () => {
      // Income R300,000: gross = R42,678 + (300,000 − 237,101 + 1) × 26%
      //   = R42,678 + 62,900 × 26% = R42,678 + R16,354 = R59,032
      // Less rebate R17,235 → R41,797
      const result = calculatePAYE(300_000);
      expect(result.marginalRate).toBe(0.26);
      expect(result.annual).toBeGreaterThan(0);
    });

    it('calculates correctly in the 31% bracket', () => {
      const result = calculatePAYE(450_000);
      expect(result.marginalRate).toBe(0.31);
    });

    it('calculates correctly in the 36% bracket', () => {
      const result = calculatePAYE(600_000);
      expect(result.marginalRate).toBe(0.36);
    });

    it('calculates correctly in the 39% bracket', () => {
      const result = calculatePAYE(750_000);
      expect(result.marginalRate).toBe(0.39);
    });

    it('calculates correctly in the 41% bracket', () => {
      const result = calculatePAYE(1_000_000);
      expect(result.marginalRate).toBe(0.41);
    });

    it('calculates correctly in the 45% bracket', () => {
      const result = calculatePAYE(2_000_000);
      expect(result.marginalRate).toBe(0.45);
    });
  });

  describe('age-based rebates', () => {
    it('applies secondary rebate for age 65', () => {
      const under65 = calculatePAYE(500_000, 64);
      const over65  = calculatePAYE(500_000, 65);
      expect(over65.annual).toBeLessThan(under65.annual);
    });

    it('applies tertiary rebate for age 75', () => {
      const at65 = calculatePAYE(500_000, 65);
      const at75 = calculatePAYE(500_000, 75);
      expect(at75.annual).toBeLessThan(at65.annual);
    });
  });

  describe('medical aid credits', () => {
    it('reduces annual PAYE when medical aid dependants are specified', () => {
      const withoutMedical = calculatePAYE(500_000, 30, 0);
      const withMedical    = calculatePAYE(500_000, 30, 2);
      expect(withMedical.annual).toBeLessThan(withoutMedical.annual);
    });

    it('never produces a negative PAYE amount', () => {
      const result = calculatePAYE(50_000, 30, 10);
      expect(result.annual).toBeGreaterThanOrEqual(0);
    });
  });

  describe('output shape', () => {
    it('returns monthly as annual / 12', () => {
      const result = calculatePAYE(600_000);
      expect(result.monthly).toBeCloseTo(result.annual / 12, 2);
    });

    it('returns a plausible effective rate', () => {
      const result = calculatePAYE(600_000);
      expect(result.effectiveRate).toBeGreaterThan(0);
      expect(result.effectiveRate).toBeLessThan(1);
    });

    it('returns zero tax for zero income', () => {
      const result = calculatePAYE(0);
      expect(result.annual).toBe(0);
      expect(result.monthly).toBe(0);
      expect(result.effectiveRate).toBe(0);
    });
  });

  describe('input validation', () => {
    it('throws for negative income', () => {
      expect(() => calculatePAYE(-1)).toThrow();
    });

    it('throws for non-numeric income', () => {
      // @ts-expect-error — testing runtime guard
      expect(() => calculatePAYE('500000')).toThrow();
    });
  });
});

describe('calculateTransferDuty', () => {
  describe('zero duty threshold', () => {
    it('returns zero duty for a property at exactly R1,100,000', () => {
      const result = calculateTransferDuty(1_100_000);
      expect(result.duty).toBe(0);
      expect(result.rate).toBe(0);
    });

    it('returns zero duty for properties below R1,100,000', () => {
      const result = calculateTransferDuty(900_000);
      expect(result.duty).toBe(0);
    });
  });

  describe('bracket calculations', () => {
    it('calculates 3% bracket correctly (R1.1m–R1.5125m)', () => {
      // R1,200,000: (1,200,000 − 1,100,001 + 1) × 3% = R3,000
      const result = calculateTransferDuty(1_200_000);
      expect(result.rate).toBe(0.03);
      expect(result.duty).toBeCloseTo(3000, 0);
    });

    it('calculates 6% bracket correctly (R1.5125m–R2.1175m)', () => {
      const result = calculateTransferDuty(2_000_000);
      expect(result.rate).toBe(0.06);
      expect(result.duty).toBeGreaterThan(0);
    });

    it('calculates 8% bracket correctly (R2.1175m–R2.7225m)', () => {
      const result = calculateTransferDuty(2_500_000);
      expect(result.rate).toBe(0.08);
    });

    it('calculates 11% bracket correctly (R2.7225m–R12.1m)', () => {
      const result = calculateTransferDuty(5_000_000);
      expect(result.rate).toBe(0.11);
    });

    it('calculates 13% bracket for properties above R12.1m', () => {
      const result = calculateTransferDuty(15_000_000);
      expect(result.rate).toBe(0.13);
    });
  });

  describe('output shape', () => {
    it('effective rate is duty / price', () => {
      const price = 2_000_000;
      const result = calculateTransferDuty(price);
      expect(result.effectiveRate).toBeCloseTo(result.duty / price, 4);
    });

    it('returns zero effective rate for a free property', () => {
      const result = calculateTransferDuty(0);
      expect(result.effectiveRate).toBe(0);
    });
  });

  describe('input validation', () => {
    it('throws for negative purchase price', () => {
      expect(() => calculateTransferDuty(-1)).toThrow();
    });

    it('throws for non-numeric input', () => {
      // @ts-expect-error — testing runtime guard
      expect(() => calculateTransferDuty('2000000')).toThrow();
    });
  });
});
