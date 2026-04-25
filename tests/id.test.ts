import { validateSAID, formatSAID } from '../src/id';

/**
 * Luhn check digit computation helper (used to derive valid test IDs).
 * Given the first 12 digits, returns the full 13-digit ID with a correct check digit.
 */
function withLuhnDigit(first12: string): string {
  const digits = (first12 + '0').split('').map(Number);
  let sum = 0;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits[i];
    if ((digits.length - 1 - i) % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  const check = (10 - (sum % 10)) % 10;
  return first12 + check.toString();
}

// Valid IDs with correct Luhn check digits, computed via withLuhnDigit().
// Format: YYMMDD GGGG S A Z
//   900104 = 1990-01-04
//   5800   = gender sequence ≥5000 → male
//   0      = citizen
//   8      = obsolete digit
//   ?      = Luhn check
const VALID_MALE_CITIZEN   = withLuhnDigit('900104580008');  // DOB 1990-01-04, male, citizen
const VALID_FEMALE_CITIZEN = withLuhnDigit('800101480008');  // DOB 1980-01-01, female, citizen
const VALID_PERM_RESIDENT  = withLuhnDigit('900104580018');  // DOB 1990-01-04, male, perm resident

describe('validateSAID', () => {
  describe('valid IDs', () => {
    it('returns valid: true for a known valid male citizen ID', () => {
      const result = validateSAID(VALID_MALE_CITIZEN);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('extracts the correct date of birth', () => {
      const result = validateSAID(VALID_MALE_CITIZEN);
      expect(result.dateOfBirth).toBeInstanceOf(Date);
      expect(result.dateOfBirth?.getFullYear()).toBe(1990);
      expect(result.dateOfBirth?.getMonth()).toBe(0); // January
      expect(result.dateOfBirth?.getDate()).toBe(4);
    });

    it('identifies a male from gender sequence >= 5000', () => {
      const result = validateSAID(VALID_MALE_CITIZEN);
      expect(result.gender).toBe('male');
    });

    it('identifies a female from gender sequence < 5000', () => {
      const result = validateSAID(VALID_FEMALE_CITIZEN);
      expect(result.gender).toBe('female');
    });

    it('identifies a citizen (digit 10 = 0)', () => {
      const result = validateSAID(VALID_MALE_CITIZEN);
      expect(result.citizenship).toBe('citizen');
    });

    it('identifies a permanent resident (digit 10 = 1)', () => {
      const result = validateSAID(VALID_PERM_RESIDENT);
      expect(result.citizenship).toBe('permanent_resident');
    });

    it('handles whitespace in the input', () => {
      const result = validateSAID(`  ${VALID_MALE_CITIZEN}  `);
      expect(result.valid).toBe(true);
    });
  });

  describe('invalid IDs', () => {
    it('returns valid: false for null-like input', () => {
      // @ts-expect-error — testing runtime guard
      expect(validateSAID(null).valid).toBe(false);
    });

    it('returns valid: false for empty string', () => {
      expect(validateSAID('').valid).toBe(false);
    });

    it('returns valid: false for fewer than 13 digits', () => {
      const result = validateSAID('900104580008');
      expect(result.valid).toBe(false);
      expect(result.error).toMatch(/13 digits/i);
    });

    it('returns valid: false for more than 13 digits', () => {
      const result = validateSAID('90010458000870');
      expect(result.valid).toBe(false);
    });

    it('returns valid: false for non-digit characters', () => {
      const result = validateSAID('900104580008A');
      expect(result.valid).toBe(false);
    });

    it('returns valid: false for an invalid Luhn check digit', () => {
      // Take a valid ID and flip its last digit to break the checksum
      const validId = VALID_MALE_CITIZEN;
      const lastDigit = parseInt(validId[12], 10);
      const flippedDigit = (lastDigit + 1) % 10;
      const tamperedId = validId.substring(0, 12) + flippedDigit.toString();
      const result = validateSAID(tamperedId);
      expect(result.valid).toBe(false);
      expect(result.error).toMatch(/luhn/i);
    });

    it('returns valid: false for an impossible date of birth', () => {
      // Build a 13-digit ID with month=13 (impossible). Date check runs before Luhn.
      // '901304580008X' — month 13 triggers date validation failure.
      const badDateId = withLuhnDigit('901304580008');
      const result = validateSAID(badDateId);
      expect(result.valid).toBe(false);
      expect(result.error).toMatch(/date/i);
    });
  });
});

describe('formatSAID', () => {
  it('formats a valid 13-digit ID into grouped segments', () => {
    const id = VALID_MALE_CITIZEN; // 900104580008X
    const formatted = formatSAID(id);
    // Expected: YYMMDD(6) GGGG(4) SC(2) Z(1) with spaces
    expect(formatted).toMatch(/^\d{6} \d{4} \d{2} \d{1}$/);
    // The first segment is always the DOB portion
    expect(formatted.startsWith('900104')).toBe(true);
  });

  it('throws for an input shorter than 13 digits', () => {
    expect(() => formatSAID('123456789012')).toThrow();
  });

  it('throws for an empty string', () => {
    expect(() => formatSAID('')).toThrow();
  });

  it('accepts IDs with leading/trailing whitespace', () => {
    const id = VALID_MALE_CITIZEN;
    const formatted = formatSAID(`  ${id}  `);
    expect(formatted).toMatch(/^\d{6} \d{4} \d{2} \d{1}$/);
  });
});
