// south-africa-utils — South African developer utilities
// ID validation, phone formatting, bank account checks, VAT validation, ZAR formatting

/**
 * Validates a South African ID number (13-digit format with Luhn check digit).
 * Extracts date of birth, gender, and citizenship status.
 */
export function validateSAIDNumber(id: string): SAIDResult {
  const cleaned = id.replace(/\s/g, '');
  if (!/^\d{13}$/.test(cleaned)) {
    return { valid: false, error: 'ID must be exactly 13 digits' };
  }

  const yearPart = cleaned.substring(0, 2);
  const monthPart = cleaned.substring(2, 4);
  const dayPart = cleaned.substring(4, 6);
  const genderDigit = parseInt(cleaned[6] ?? '0', 10);
  const citizenDigit = parseInt(cleaned[10] ?? '0', 10);

  const currentYear = new Date().getFullYear();
  const currentShortYear = currentYear % 100;
  const century = parseInt(yearPart) <= currentShortYear ? '20' : '19';
  const dateOfBirth = `${century}${yearPart}-${monthPart}-${dayPart}`;

  const d = new Date(dateOfBirth);
  if (d.toString() === 'Invalid Date') {
    return { valid: false, error: 'Invalid date of birth in ID number' };
  }

  // Luhn check digit
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(cleaned[i] ?? '0', 10);
    if (i % 2 === 0) {
      sum += digit;
    } else {
      const doubled = digit * 2;
      sum += doubled > 9 ? doubled - 9 : doubled;
    }
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  const lastDigit = parseInt(cleaned[12] ?? '0', 10);

  if (checkDigit !== lastDigit) {
    return { valid: false, error: 'Check digit validation failed' };
  }

  return {
    valid: true,
    dateOfBirth,
    gender: genderDigit >= 5 ? 'Male' : 'Female',
    citizenStatus: citizenDigit === 0 ? 'SA Citizen' : citizenDigit === 1 ? 'Permanent Resident' : 'Unknown',
  };
}

export interface SAIDResult {
  valid: boolean;
  dateOfBirth?: string;
  gender?: string;
  citizenStatus?: string;
  error?: string;
}

/**
 * Formats a South African phone number to standard 0XX XXX XXXX format.
 * Supports +27, 27, and 0 prefixes.
 */
export function formatSAPhoneNumber(phone: string): string | null {
  const cleaned = phone.replace(/[^0-9+]/g, '');

  if (cleaned.startsWith('+27') && cleaned.length === 12) {
    return `0${cleaned.substring(3, 5)} ${cleaned.substring(5, 9)} ${cleaned.substring(9)}`;
  }
  if (cleaned.startsWith('27') && cleaned.length === 11) {
    return `0${cleaned.substring(2, 4)} ${cleaned.substring(4, 8)} ${cleaned.substring(8)}`;
  }
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return `${cleaned.substring(0, 3)} ${cleaned.substring(3, 7)} ${cleaned.substring(7)}`;
  }

  return null;
}

/**
 * Known South African bank branch code prefixes.
 */
export const SA_BRANCH_CODES: Record<string, string> = {
  '470010': 'ABSA',
  '470019': 'ABSA',
  '632005': 'ABSA',
  '632006': 'ABSA',
  '678910': 'ABSA',
  '051001': 'Capitec',
  '051002': 'Capitec',
  '470057': 'Discovery Bank',
  '470058': 'Discovery Bank',
  '250655': 'FNB',
  '25065501': 'FNB',
  '261101': 'FNB',
  '261251': 'FNB',
  '470059': 'Investec',
  '580105': 'Nedbank',
  '198765': 'Nedbank',
  '150375': 'Standard Bank',
  '020909': 'Standard Bank',
  '051601': 'Standard Bank',
  '063400': 'Standard Bank',
  '000101': 'Standard Bank',
  '051302': 'TymeBank',
  '678000': 'African Bank',
};

/**
 * Validates a South African bank account format.
 * Checks branch code (6 digits) against known banks and account number length (6-12 digits).
 */
export function checkSABankAccount(
  branchCode: string,
  accountNumber: string
): SABankAccountResult {
  const cleanedBranch = branchCode.replace(/\s/g, '');
  const cleanedAccount = accountNumber.replace(/[^0-9]/g, '');

  if (!/^\d{6}$/.test(cleanedBranch)) {
    return { valid: false, error: 'Branch code must be 6 digits' };
  }

  const bankName = SA_BRANCH_CODES[cleanedBranch] ?? null;

  if (cleanedAccount.length < 6 || cleanedAccount.length > 12) {
    return {
      valid: false,
      error: `Account number must be 6-12 digits (got ${cleanedAccount.length})`,
    };
  }

  return { valid: true, bank: bankName ?? 'Unknown branch code' };
}

export interface SABankAccountResult {
  valid: boolean;
  bank?: string;
  error?: string;
}

/**
 * Validates a South African VAT number.
 * Format: 10 digits starting with 4, 9, or 0 (with check digit logic).
 */
export function validateSAVATNumber(vat: string): SAVATResult {
  const cleaned = vat.replace(/\s/g, '');

  if (!/^\d{10}$/.test(cleaned)) {
    return { valid: false, error: 'VAT number must be exactly 10 digits' };
  }

  if (!['4', '9', '0'].includes(cleaned[0] ?? '')) {
    return { valid: false, error: 'VAT number must start with 4, 9, or 0' };
  }

  // SARS check digit algorithm
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const digit = parseInt(cleaned[i] ?? '0', 10);
    const factor = i % 2 === 0 ? 2 : 1;
    const product = digit * factor;
    sum += product > 9 ? Math.floor(product / 10) + (product % 10) : product;
  }

  const checkDigit = (10 - (sum % 10)) % 10;
  const providedCheck = parseInt(cleaned[9] ?? '0', 10);

  if (checkDigit !== providedCheck) {
    return { valid: false, error: 'VAT check digit validation failed' };
  }

  return { valid: true };
}

export interface SAVATResult {
  valid: boolean;
  error?: string;
}

/**
 * Formats a number as South African Rand (ZAR) currency.
 */
export function formatZAR(amount: number): string {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Parses a ZAR currency string back to a number.
 */
export function parseZAR(currencyString: string): number | null {
  const cleaned = currencyString.replace(/[^0-9.\-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}
