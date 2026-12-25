// Client-safe. The courier refuses a street address with fewer characters than this (spaces not counted),
// so checkout must not accept an order that could never be shipped.
const MIN_ADDRESS_CHARS = 10

export const ADDRESS_TOO_SHORT = `Please enter your complete street address: house/flat number, building and street (at least ${MIN_ADDRESS_CHARS} characters).`

export function isAddressTooShort(line1?: string | null, line2?: string | null) {
  return `${line1 ?? ''}${line2 ?? ''}`.replace(/\s/g, '').length < MIN_ADDRESS_CHARS
}
