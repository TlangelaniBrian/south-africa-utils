import { validateSAPhoneNumber } from '../src/phone';

describe('validateSAPhoneNumber', () => {
  describe('valid numbers', () => {
    it('accepts a 10-digit local MTN number', () => {
      const result = validateSAPhoneNumber('0831234567');
      expect(result.valid).toBe(true);
      expect(result.network).toBe('MTN');
    });

    it('accepts a local number with spaces', () => {
      const result = validateSAPhoneNumber('083 123 4567');
      expect(result.valid).toBe(true);
    });

    it('accepts a local number with hyphens', () => {
      const result = validateSAPhoneNumber('083-123-4567');
      expect(result.valid).toBe(true);
    });

    it('accepts +27 international format', () => {
      const result = validateSAPhoneNumber('+27831234567');
      expect(result.valid).toBe(true);
    });

    it('formats to international notation', () => {
      const result = validateSAPhoneNumber('0831234567');
      expect(result.formatted).toBe('+27 83 123 4567');
    });

    it('detects Vodacom for 082 prefix', () => {
      const result = validateSAPhoneNumber('0821234567');
      expect(result.network).toBe('Vodacom');
    });

    it('detects Vodacom for 072 prefix', () => {
      const result = validateSAPhoneNumber('0721234567');
      expect(result.network).toBe('Vodacom');
    });

    it('detects Vodacom for 071 prefix', () => {
      const result = validateSAPhoneNumber('0711234567');
      expect(result.network).toBe('Vodacom');
    });

    it('detects Cell C for 084 prefix', () => {
      const result = validateSAPhoneNumber('0841234567');
      expect(result.network).toBe('Cell C');
    });

    it('detects Cell C for 064 prefix', () => {
      const result = validateSAPhoneNumber('0641234567');
      expect(result.network).toBe('Cell C');
    });

    it('detects Telkom for 081 prefix', () => {
      const result = validateSAPhoneNumber('0811234567');
      expect(result.network).toBe('Telkom');
    });

    it('detects Rain for 061 prefix', () => {
      const result = validateSAPhoneNumber('0611234567');
      expect(result.network).toBe('Rain');
    });

    it('detects shared MTN / Cell C for 074 prefix', () => {
      const result = validateSAPhoneNumber('0741234567');
      expect(result.network).toBe('MTN / Cell C');
    });

    it('accepts 27XXXXXXXXX without leading +', () => {
      const result = validateSAPhoneNumber('27831234567');
      expect(result.valid).toBe(true);
      expect(result.formatted).toBe('+27 83 123 4567');
    });

    it('returns undefined network for unknown prefix', () => {
      const result = validateSAPhoneNumber('0901234567');
      expect(result.valid).toBe(true);
      expect(result.network).toBeUndefined();
    });
  });

  describe('invalid numbers', () => {
    it('returns valid: false for empty string', () => {
      expect(validateSAPhoneNumber('').valid).toBe(false);
    });

    it('returns valid: false for null-like input', () => {
      // @ts-expect-error — testing runtime guard
      expect(validateSAPhoneNumber(null).valid).toBe(false);
    });

    it('returns valid: false for a number not starting with 0', () => {
      const result = validateSAPhoneNumber('1831234567');
      expect(result.valid).toBe(false);
    });

    it('returns valid: false for fewer than 10 digits', () => {
      const result = validateSAPhoneNumber('083123456');
      expect(result.valid).toBe(false);
    });

    it('returns valid: false for more than 10 digits', () => {
      const result = validateSAPhoneNumber('08312345678');
      expect(result.valid).toBe(false);
    });

    it('returns valid: false for a +27 number with wrong digit count', () => {
      const result = validateSAPhoneNumber('+2783123456');
      expect(result.valid).toBe(false);
    });

    it('returns valid: false for letters in the number', () => {
      const result = validateSAPhoneNumber('083ABCDEFG');
      expect(result.valid).toBe(false);
    });
  });
});
