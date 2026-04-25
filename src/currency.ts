/**
 * South African currency and VAT utilities.
 */

export interface FormatZAROptions {
  /** Number of decimal places (default: 2) */
  decimals?: number;
  /** Whether to include the R symbol (default: true) */
  symbol?: boolean;
}

export interface VATValidationResult {
  valid: boolean;
  error?: string;
}

const VAT_REGEX = /^4\d{9}$/;

/**
 * Formats a numeric amount as South African Rand (ZAR).
 *
 * @param amount - The numeric amount to format
 * @param options - Formatting options
 * @returns Formatted string, e.g. "R 1,234.56"
 *
 * @example
 * formatZAR(1234.56);          // 'R 1,234.56'
 * formatZAR(1234.56, { symbol: false }); // '1,234.56'
 * formatZAR(1234, { decimals: 0 });      // 'R 1,234'
 */
export function formatZAR(amount: number, options: FormatZAROptions = {}): string {
  if (typeof amount !== 'number' || !isFinite(amount)) {
    throw new Error('Amount must be a finite number');
  }

  const decimals = options.decimals !== undefined ? options.decimals : 2;
  const includeSymbol = options.symbol !== undefined ? options.symbol : true;

  if (decimals < 0 || !Number.isInteger(decimals)) {
    throw new Error('Decimals must be a non-negative integer');
  }

  const fixed = amount.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');

  // Add thousands separators to the integer part
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const numberStr = decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;

  return includeSymbol ? `R ${numberStr}` : numberStr;
}

/**
 * Validates a South African VAT registration number.
 *
 * SA VAT numbers are exactly 10 digits and must start with 4.
 *
 * @param vat - The VAT number string to validate
 * @returns Validation result
 *
 * @example
 * validateVATNumber('4123456789'); // { valid: true }
 * validateVATNumber('1234567890'); // { valid: false, error: '...' }
 */
export function validateVATNumber(vat: string): VATValidationResult {
  if (!vat || typeof vat !== 'string') {
    return { valid: false, error: 'VAT number must be a non-empty string' };
  }

  const trimmed = vat.trim().replace(/\s/g, '');

  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, error: 'VAT number must contain digits only' };
  }

  if (trimmed.length !== 10) {
    return { valid: false, error: 'VAT number must be exactly 10 digits' };
  }

  if (!VAT_REGEX.test(trimmed)) {
    return { valid: false, error: 'SA VAT numbers must start with the digit 4' };
  }

  return { valid: true };
}
