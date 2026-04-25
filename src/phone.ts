/**
 * South African phone number validation and formatting utilities.
 *
 * SA numbers are 10 digits, starting with 0 (local format)
 * or +27 followed by 9 digits (international format).
 *
 * Network prefix mapping (first 3 digits of the 10-digit local form):
 *   MTN:     060, 063, 066, 073, 074, 083
 *   Vodacom: 071, 072, 082
 *   Cell C:  064, 074, 084
 *   Telkom:  081
 *   Rain:    061
 *
 * Note: 074 is shared between MTN and Cell C; both are listed.
 */

export interface PhoneValidationResult {
  valid: boolean;
  formatted?: string;
  network?: string;
  error?: string;
}

const LOCAL_PHONE_REGEX = /^0[0-9]{9}$/;
const INTL_PHONE_REGEX = /^\+27[0-9]{9}$/;
const STRIP_CHARS_REGEX = /[\s\-().]/g;

/** Maps 3-digit prefix (without leading zero) to network name */
const NETWORK_PREFIXES: Record<string, string> = {
  // MTN
  '60': 'MTN',
  '63': 'MTN',
  '66': 'MTN',
  '73': 'MTN',
  '83': 'MTN',
  // Vodacom
  '71': 'Vodacom',
  '72': 'Vodacom',
  '82': 'Vodacom',
  // Cell C — 74 overlaps with MTN; we favour Cell C for 074 per ICASA
  '84': 'Cell C',
  '64': 'Cell C',
  // Telkom Mobile
  '81': 'Telkom',
  // Rain
  '61': 'Rain',
};

/**
 * Resolves network for a prefix, handling the 074 overlap.
 * ICASA allocates 074 shared between MTN and Cell C; we report both.
 */
const SHARED_PREFIXES: Record<string, string> = {
  '74': 'MTN / Cell C',
};

function normaliseToLocal(phone: string): string | null {
  const stripped = phone.trim().replace(STRIP_CHARS_REGEX, '');

  if (LOCAL_PHONE_REGEX.test(stripped)) {
    return stripped;
  }

  if (INTL_PHONE_REGEX.test(stripped)) {
    return '0' + stripped.substring(3);
  }

  // Handle 27XXXXXXXXX (missing the +)
  if (/^27[0-9]{9}$/.test(stripped)) {
    return '0' + stripped.substring(2);
  }

  return null;
}

function detectNetwork(localNumber: string): string | undefined {
  // Prefix is digits 2-3 of the 10-digit local number (after the leading 0)
  const prefix = localNumber.substring(1, 3);

  if (SHARED_PREFIXES[prefix]) {
    return SHARED_PREFIXES[prefix];
  }

  return NETWORK_PREFIXES[prefix];
}

function toInternational(localNumber: string): string {
  return '+27 ' + localNumber.substring(1, 3) + ' ' +
    localNumber.substring(3, 6) + ' ' +
    localNumber.substring(6, 10);
}

/**
 * Validates a South African mobile or landline phone number.
 *
 * Accepts local format (0XX XXX XXXX) or international (+27 XX XXX XXXX).
 * Strips spaces, hyphens, and parentheses before validating.
 *
 * @param phone - The phone number string to validate
 * @returns Validation result with E.164-like formatted number and detected network
 *
 * @example
 * validateSAPhoneNumber('083 123 4567');
 * // { valid: true, formatted: '+27 83 123 4567', network: 'MTN' }
 *
 * validateSAPhoneNumber('+27721234567');
 * // { valid: true, formatted: '+27 72 123 4567', network: 'Vodacom' }
 */
export function validateSAPhoneNumber(phone: string): PhoneValidationResult {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, error: 'Phone number must be a non-empty string' };
  }

  const local = normaliseToLocal(phone);

  if (!local) {
    return {
      valid: false,
      error:
        'Invalid SA phone number. Expected 10 digits starting with 0, or +27 followed by 9 digits',
    };
  }

  const network = detectNetwork(local);
  const formatted = toInternational(local);

  return { valid: true, formatted, network };
}
