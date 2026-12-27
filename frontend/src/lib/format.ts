import { Decimal } from 'decimal.js'
import type { Currency } from '../app/scope'

const symbols: Record<Currency, string> = { USD: '$', ILS: '₪' }

function sign(value: Decimal, showPlus: boolean): string {
  if (value.isZero()) return ''
  return value.isNegative() ? '−' : showPlus ? '+' : ''
}

/** Two decimals with thousands separators: 1234.5 is "1,234.50". */
function digits(value: Decimal): string {
  return value.abs().toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',')
}

export function formatMoney(value: Decimal, currency: Currency, showPlus = false): string {
  const rounded = value.toDecimalPlaces(2)
  return sign(rounded, showPlus) + symbols[currency] + digits(rounded)
}

export function formatPercent(value: Decimal, showPlus = false): string {
  const rounded = value.toDecimalPlaces(2)
  return `${sign(rounded, showPlus)}${digits(rounded)}%`
}
