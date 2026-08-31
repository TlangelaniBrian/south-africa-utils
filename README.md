# south-africa-utils

South African developer utilities: ID number validation, phone formatting, bank account checks, VAT number validation, ZAR currency formatting.

Zero dependencies. Fully typed. Works in Node.js and browser.

## Install without npm login

Until the package is published to npm, install from the GitHub Release:

```bash
# Download south-africa-utils-1.0.0.tgz from the release, then:
npm install ./south-africa-utils-1.0.0.tgz
```

[Latest release](https://github.com/TlangelaniBrian/south-africa-utils/releases/latest)

## Installation

```bash
npm install south-africa-utils
```

## API

### `validateSAIDNumber(id: string): SAIDResult`

Validates a South African ID number (13-digit format with Luhn check digit).

```typescript
import { validateSAIDNumber } from 'south-africa-utils';

const result = validateSAIDNumber('9002285800088');
console.log(result);
// {
//   valid: true,
//   dateOfBirth: '1990-02-28',
//   gender: 'Female',
//   citizenStatus: 'SA Citizen'
// }
```

### `formatSAPhoneNumber(phone: string): string | null`

Formats SA phone numbers. Supports `+27`, `27`, and `0` prefixes.

```typescript
import { formatSAPhoneNumber } from 'south-africa-utils';

formatSAPhoneNumber('+27721234567');  // '072 1234 567'
formatSAPhoneNumber('0721234567');    // '072 1234 567'
```

### `checkSABankAccount(branchCode: string, accountNumber: string): SABankAccountResult`

Validates SA bank account format. Recognises major SA banks by branch code.

```typescript
import { checkSABankAccount } from 'south-africa-utils';

const result = checkSABankAccount('632005', '123456789');
if (result.valid) {
  console.log(`Bank: ${result.bank}`); // 'ABSA'
}
```

### `validateSAVATNumber(vat: string): SAVATResult`

Validates a South African VAT number (10 digits with SARS check digit).

```typescript
import { validateSAVATNumber } from 'south-africa-utils';

validateSAVATNumber('4123456789');
```

### `formatZAR(amount: number): string`

Formats a number as ZAR currency.

```typescript
import { formatZAR } from 'south-africa-utils';

formatZAR(1500.50);  // 'R 1 500,50'
```

### `parseZAR(currencyString: string): number | null`

Parses a ZAR currency string back to a number.

```typescript
parseZAR('R 1 500,50');  // 1500.50
```

## License

MIT

---

Built by Tlangelani Brian Mkhabela.
