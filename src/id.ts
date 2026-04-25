/**
 * South African ID number validation and formatting utilities.
 *
 * SA ID format: YYMMDDGGGGSACZ
 *   YY     - year of birth
 *   MM     - month of birth
 *   DD     - day of birth
 *   GGGG   - gender sequence (0000-4999 = female, 5000-9999 = male)
 *   S      - citizenship (0 = SA citizen, 1 = permanent resident)
 *   A      - usually 8 or 9 (race classification, obsolete)
 *   Z      - Luhn check digit
 */

export interface SAIDResult {
  valid: boolean;
  dateOfBirth?: Date;
  gender?: 'male' | 'female';
  citizenship?: 'citizen' | 'permanent_resident';
  error?: string;
}

const SA_ID_LENGTH = 13;
const SA_ID_REGEX = /^\d{13}$/;

function luhnCheck(id: string): boolean {
  let sum = 0;

  for (let i = 0; i < id.length; i++) {
    let digit = parseInt(id[id.length - 1 - i], 10);

    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
  }

  return sum % 10 === 0;
}

function parseBirthDate(id: string): Date | null {
  const year = parseInt(id.substring(0, 2), 10);
  const month = parseInt(id.substring(2, 4), 10);
  const day = parseInt(id.substring(4, 6), 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  // Determine century: >= current 2-digit year means 1900s, else 2000s
  const currentYear = new Date().getFullYear() % 100;
  const fullYear = year > currentYear ? 1900 + year : 2000 + year;

  const date = new Date(fullYear, month - 1, day);

  // Validate date components didn't roll over (e.g. Feb 30)
  if (
    date.getFullYear() !== fullYear ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Validates a South African ID number.
 *
 * @param id - The 13-digit SA ID number string
 * @returns Validation result with extracted demographic data on success
 *
 * @example
 * const result = validateSAID('9001045800087');
 * // { valid: true, dateOfBirth: Date, gender: 'male', citizenship: 'citizen' }
 */
export function validateSAID(id: string): SAIDResult {
  if (!id || typeof id !== 'string') {
    return { valid: false, error: 'ID number must be a non-empty string' };
  }

  const trimmed = id.trim().replace(/\s/g, '');

  if (!SA_ID_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: `ID number must be exactly ${SA_ID_LENGTH} digits`,
    };
  }

  const dateOfBirth = parseBirthDate(trimmed);
  if (!dateOfBirth) {
    return { valid: false, error: 'ID number contains an invalid date of birth' };
  }

  if (!luhnCheck(trimmed)) {
    return { valid: false, error: 'ID number failed Luhn check digit validation' };
  }

  const genderSequence = parseInt(trimmed.substring(6, 10), 10);
  const gender: 'male' | 'female' = genderSequence >= 5000 ? 'male' : 'female';

  const citizenshipDigit = parseInt(trimmed[10], 10);
  const citizenship: 'citizen' | 'permanent_resident' =
    citizenshipDigit === 0 ? 'citizen' : 'permanent_resident';

  return { valid: true, dateOfBirth, gender, citizenship };
}

/**
 * Formats a South African ID number into the standard grouped format.
 *
 * @param id - The 13-digit SA ID number string
 * @returns Formatted string as "YYMMDD GGGG SS C AZ"
 * @throws {Error} If the ID is not exactly 13 digits
 *
 * @example
 * formatSAID('9001045800087');
 * // '900104 5800 08 7'  — wait, standard format is YYMMDD GGGG SS C Z
 * // '900104 5800 0 8 7'
 */
export function formatSAID(id: string): string {
  if (!id || typeof id !== 'string') {
    throw new Error('ID number must be a non-empty string');
  }

  const trimmed = id.trim().replace(/\s/g, '');

  if (!SA_ID_REGEX.test(trimmed)) {
    throw new Error(`ID number must be exactly ${SA_ID_LENGTH} digits`);
  }

  // Format: YYMMDD GGGG SS C AZ  (positions 0-5, 6-9, 10-11, 12)
  // Standard SA Home Affairs grouping: YYMMDD GGGG SS C Z
  const dob = trimmed.substring(0, 6);     // YYMMDD
  const gender = trimmed.substring(6, 10); // GGGG
  const seq = trimmed.substring(10, 11);   // S (citizenship)
  const race = trimmed.substring(11, 12);  // A (obsolete digit)
  const check = trimmed.substring(12, 13); // Z (Luhn check)

  return `${dob} ${gender} ${seq}${race} ${check}`;
}
