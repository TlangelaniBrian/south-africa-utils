/**
 * South African bank account number validation utilities.
 *
 * Validation is based on publicly documented account number length and
 * format requirements per bank. Full modular check digit validation
 * (where applicable) requires proprietary bank specifications not in the
 * public domain; this module performs structural validation only.
 *
 * Supported banks:
 *   - FNB (First National Bank)
 *   - Standard Bank
 *   - Nedbank
 *   - ABSA
 *   - Capitec
 *   - TymeBank
 */

export type SupportedBank =
  | 'fnb'
  | 'standard'
  | 'nedbank'
  | 'absa'
  | 'capitec'
  | 'tymebank';

export interface BankAccountValidationResult {
  valid: boolean;
  error?: string;
}

interface BankSpec {
  name: string;
  minLength: number;
  maxLength: number;
  /** Optional: must start with one of these digit strings */
  prefixes?: string[];
}

const BANK_SPECS: Record<SupportedBank, BankSpec> = {
  fnb: {
    name: 'FNB',
    minLength: 9,
    maxLength: 11,
  },
  standard: {
    name: 'Standard Bank',
    minLength: 9,
    maxLength: 9,
  },
  nedbank: {
    name: 'Nedbank',
    minLength: 8,
    maxLength: 11,
  },
  absa: {
    name: 'ABSA',
    minLength: 9,
    maxLength: 10,
  },
  capitec: {
    name: 'Capitec',
    minLength: 10,
    maxLength: 10,
  },
  tymebank: {
    name: 'TymeBank',
    minLength: 10,
    maxLength: 10,
    prefixes: ['5'],
  },
};

const SUPPORTED_BANKS = Object.keys(BANK_SPECS) as SupportedBank[];

/**
 * Validates a South African bank account number for a given bank.
 *
 * Performs structural validation: digit-only format and length constraints.
 * TymeBank accounts additionally must start with the digit 5.
 *
 * @param account - The account number string to validate
 * @param bank - The bank identifier
 * @returns Validation result
 *
 * @example
 * validateBankAccountNumber('1234567890', 'capitec');
 * // { valid: true }
 *
 * validateBankAccountNumber('123', 'fnb');
 * // { valid: false, error: 'FNB account numbers must be 9–11 digits' }
 */
export function validateBankAccountNumber(
  account: string,
  bank: SupportedBank,
): BankAccountValidationResult {
  if (!account || typeof account !== 'string') {
    return { valid: false, error: 'Account number must be a non-empty string' };
  }

  if (!SUPPORTED_BANKS.includes(bank)) {
    return {
      valid: false,
      error: `Unsupported bank. Supported banks: ${SUPPORTED_BANKS.join(', ')}`,
    };
  }

  const trimmed = account.trim().replace(/\s/g, '');

  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, error: 'Account number must contain digits only' };
  }

  const spec = BANK_SPECS[bank];
  const { minLength, maxLength, name, prefixes } = spec;

  if (trimmed.length < minLength || trimmed.length > maxLength) {
    const lengthDesc =
      minLength === maxLength
        ? `exactly ${minLength} digits`
        : `${minLength}–${maxLength} digits`;

    return {
      valid: false,
      error: `${name} account numbers must be ${lengthDesc}`,
    };
  }

  if (prefixes && prefixes.length > 0) {
    const hasValidPrefix = prefixes.some((prefix) => trimmed.startsWith(prefix));

    if (!hasValidPrefix) {
      return {
        valid: false,
        error: `${name} account numbers must start with: ${prefixes.join(' or ')}`,
      };
    }
  }

  return { valid: true };
}
