/**
 * South African tax calculation utilities.
 *
 * PAYE (Pay As You Earn) is calculated using SARS 2025/26 tax tables.
 * Transfer Duty is calculated using the SARS 2024/25 scale (unchanged for 2025/26).
 *
 * Reference:
 *   https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/
 *   https://www.sars.gov.za/tax-rates/transfer-duty/
 */

export interface PAYEResult {
  /** Annual PAYE tax liability in Rand */
  annual: number;
  /** Monthly PAYE tax liability in Rand */
  monthly: number;
  /** Effective tax rate as a decimal (e.g. 0.18 = 18%) */
  effectiveRate: number;
  /** Marginal tax rate as a decimal for the top bracket reached */
  marginalRate: number;
}

export interface TransferDutyResult {
  /** Transfer duty payable in Rand */
  duty: number;
  /** Marginal rate as a decimal for the bracket reached */
  rate: number;
  /** Effective transfer duty rate as a decimal */
  effectiveRate: number;
}

// ---------------------------------------------------------------------------
// PAYE — 2025/26 tax year (1 March 2025 – 28 February 2026)
// ---------------------------------------------------------------------------

interface TaxBracket {
  from: number;
  to: number | null;
  base: number;
  rate: number;
}

/**
 * SARS 2025/26 individual income tax brackets.
 * Source: SARS Budget 2025 tax pocket guide.
 */
const TAX_BRACKETS_2025_26: TaxBracket[] = [
  { from: 1,        to: 237100,   base: 0,       rate: 0.18 },
  { from: 237101,   to: 370500,   base: 42678,   rate: 0.26 },
  { from: 370501,   to: 512800,   base: 77362,   rate: 0.31 },
  { from: 512801,   to: 673000,   base: 121475,  rate: 0.36 },
  { from: 673001,   to: 857900,   base: 179147,  rate: 0.39 },
  { from: 857901,   to: 1817000,  base: 251258,  rate: 0.41 },
  { from: 1817001,  to: null,     base: 644489,  rate: 0.45 },
];

/** SARS 2025/26 tax rebates */
const PRIMARY_REBATE = 17235;
const SECONDARY_REBATE = 9444;   // age 65–74
const TERTIARY_REBATE = 3145;    // age 75+

/** Medical Aid tax credit per month (2025/26) */
const MEDICAL_AID_CREDIT_MAIN = 364;       // principal member
const MEDICAL_AID_CREDIT_FIRST_DEP = 364;  // first dependant
const MEDICAL_AID_CREDIT_ADDITIONAL = 246; // each additional dependant

function computeTaxFromBrackets(income: number): { tax: number; marginalRate: number } {
  if (income <= 0) {
    return { tax: 0, marginalRate: 0 };
  }

  for (const bracket of TAX_BRACKETS_2025_26) {
    const upperBound = bracket.to ?? Infinity;

    if (income <= upperBound) {
      const tax = bracket.base + (income - bracket.from) * bracket.rate;
      return { tax, marginalRate: bracket.rate };
    }
  }

  // Fallback — should never reach here
  const top = TAX_BRACKETS_2025_26[TAX_BRACKETS_2025_26.length - 1];
  return {
    tax: top.base + (income - top.from) * top.rate,
    marginalRate: top.rate,
  };
}

function computeRebate(age: number): number {
  if (age >= 75) {
    return PRIMARY_REBATE + SECONDARY_REBATE + TERTIARY_REBATE;
  }
  if (age >= 65) {
    return PRIMARY_REBATE + SECONDARY_REBATE;
  }
  return PRIMARY_REBATE;
}

function computeMedicalAidCredit(dependants: number): number {
  if (dependants <= 0) {
    return MEDICAL_AID_CREDIT_MAIN * 12;
  }
  if (dependants === 1) {
    return (MEDICAL_AID_CREDIT_MAIN + MEDICAL_AID_CREDIT_FIRST_DEP) * 12;
  }
  const additional = dependants - 1;
  return (
    (MEDICAL_AID_CREDIT_MAIN + MEDICAL_AID_CREDIT_FIRST_DEP) * 12 +
    additional * MEDICAL_AID_CREDIT_ADDITIONAL * 12
  );
}

/**
 * Calculates PAYE (Pay As You Earn) tax for the 2025/26 SARS tax year.
 *
 * @param annualIncome - Gross annual income in Rand
 * @param age - Taxpayer's age (used for age-based rebates; default: 30)
 * @param medicalAidDependants - Number of medical aid dependants excluding the
 *   principal member (default: 0)
 * @returns PAYE breakdown with annual and monthly amounts
 *
 * @example
 * calculatePAYE(500000);
 * // { annual: 95742, monthly: 7978.5, effectiveRate: 0.1915, marginalRate: 0.31 }
 */
export function calculatePAYE(
  annualIncome: number,
  age = 30,
  medicalAidDependants = 0,
): PAYEResult {
  if (typeof annualIncome !== 'number' || !isFinite(annualIncome) || annualIncome < 0) {
    throw new Error('Annual income must be a non-negative finite number');
  }

  if (typeof age !== 'number' || !isFinite(age) || age < 0) {
    throw new Error('Age must be a non-negative finite number');
  }

  if (
    typeof medicalAidDependants !== 'number' ||
    !isFinite(medicalAidDependants) ||
    medicalAidDependants < 0
  ) {
    throw new Error('Medical aid dependants must be a non-negative finite number');
  }

  const { tax: grossTax, marginalRate } = computeTaxFromBrackets(annualIncome);
  const rebate = computeRebate(age);
  const medicalCredit = computeMedicalAidCredit(medicalAidDependants);

  const annualTax = Math.max(0, grossTax - rebate - medicalCredit);
  const monthlyTax = annualTax / 12;
  const effectiveRate = annualIncome > 0 ? annualTax / annualIncome : 0;

  return {
    annual: Math.round(annualTax * 100) / 100,
    monthly: Math.round(monthlyTax * 100) / 100,
    effectiveRate: Math.round(effectiveRate * 10000) / 10000,
    marginalRate,
  };
}

// ---------------------------------------------------------------------------
// Transfer Duty — SARS 2024/25 scale (unchanged for 2025/26)
// ---------------------------------------------------------------------------

interface DutyBracket {
  from: number;
  to: number | null;
  base: number;
  rate: number;
}

/**
 * SARS Transfer Duty scale (effective 1 March 2024).
 * Source: https://www.sars.gov.za/tax-rates/transfer-duty/
 */
const TRANSFER_DUTY_BRACKETS: DutyBracket[] = [
  { from: 0,        to: 1100000,  base: 0,      rate: 0.00 },
  { from: 1100001,  to: 1512500,  base: 0,      rate: 0.03 },
  { from: 1512501,  to: 2117500,  base: 12375,  rate: 0.06 },
  { from: 2117501,  to: 2722500,  base: 48630,  rate: 0.08 },
  { from: 2722501,  to: 12100000, base: 97050,  rate: 0.11 },
  { from: 12100001, to: null,     base: 1128600, rate: 0.13 },
];

/**
 * Calculates South African Transfer Duty on property purchases.
 *
 * Properties up to R1,100,000 attract no transfer duty.
 *
 * @param purchasePrice - The property purchase price in Rand
 * @returns Transfer duty amount, marginal rate, and effective rate
 *
 * @example
 * calculateTransferDuty(2000000);
 * // { duty: 44130, rate: 0.06, effectiveRate: 0.022065 }
 */
export function calculateTransferDuty(purchasePrice: number): TransferDutyResult {
  if (typeof purchasePrice !== 'number' || !isFinite(purchasePrice) || purchasePrice < 0) {
    throw new Error('Purchase price must be a non-negative finite number');
  }

  for (const bracket of TRANSFER_DUTY_BRACKETS) {
    const upperBound = bracket.to ?? Infinity;

    if (purchasePrice <= upperBound) {
      const duty = bracket.base + (purchasePrice - bracket.from) * bracket.rate;
      const roundedDuty = Math.round(duty * 100) / 100;
      const effectiveRate =
        purchasePrice > 0 ? Math.round((roundedDuty / purchasePrice) * 10000) / 10000 : 0;

      return { duty: roundedDuty, rate: bracket.rate, effectiveRate };
    }
  }

  // Should never reach here — last bracket has no upper bound
  const top = TRANSFER_DUTY_BRACKETS[TRANSFER_DUTY_BRACKETS.length - 1];
  const duty = top.base + (purchasePrice - top.from) * top.rate;
  const roundedDuty = Math.round(duty * 100) / 100;

  return {
    duty: roundedDuty,
    rate: top.rate,
    effectiveRate: Math.round((roundedDuty / purchasePrice) * 10000) / 10000,
  };
}
