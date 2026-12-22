import { roundToCentavos } from '../engine/money.ts'
import type { MonthlyPayResult } from '../engine/monthlyPay.ts'

/** One month, one cutoff (pay twice a month), or the whole year. */
export type PayslipPeriod = 'monthly' | 'cutoff' | 'annual'

const MONTHS_IN_PERIOD: Record<PayslipPeriod, number> = { monthly: 1, cutoff: 0.5, annual: 12 }

/** The amounts as typed, per month. The result has only their total. */
export interface MonthlyLines {
  basic: number
  allowance: number
  deMinimis: number
}

export interface Payslip {
  period: PayslipPeriod
  basic: number
  allowance: number
  deMinimis: number
  /** Annual only: the year's 13th month and bonuses, before tax. Zero otherwise. Part of the gross. */
  bonuses: number
  gross: number
  sss: number
  philhealth: number
  pagibig: number
  /** Income tax for the period. In the annual slip it is the whole year's, bonuses included. */
  tax: number
  /** Annual only: the part of the year's tax that the 13th month and bonuses cause. Zero otherwise. */
  bonusTax: number
  /** Contributions plus tax, the exact sum of the lines above. */
  totalDeductions: number
  /** Gross minus total deductions. In the annual slip this is everything received in the year. */
  net: number
  /** Annual only: the 13th month and bonuses after the tax they cause. Zero otherwise. */
  netBonuses: number
  /** The net without the 13th month and bonuses: the twelve ordinary months, in the annual slip. */
  netRegular: number
}

/**
 * Builds one payslip from the monthly result. Each line is scaled and rounded on its own,
 * and the totals are summed from those rounded lines, so the slip adds up to the centavo.
 * The 13th month and bonuses are paid once a year, so only the annual slip includes them.
 */
export function payslipFor(result: MonthlyPayResult, lines: MonthlyLines, period: PayslipPeriod): Payslip {
  const months = MONTHS_IN_PERIOD[period]
  const scaled = (monthly: number) => roundToCentavos(monthly * months)
  const isAnnual = period === 'annual'

  const sss = scaled(result.sss)
  const philhealth = scaled(result.philhealth)
  const pagibig = scaled(result.pagibig)
  const bonuses = isAnnual ? result.thirteenthMonth : 0
  const bonusTax = isAnnual ? result.taxOnBonuses : 0
  const gross = roundToCentavos(scaled(result.grossMonthly) + bonuses)
  const tax = isAnnual ? roundToCentavos(result.taxYearly) : scaled(result.taxMonthly)
  const totalDeductions = roundToCentavos(sss + philhealth + pagibig + tax)
  const net = roundToCentavos(gross - totalDeductions)
  const netBonuses = roundToCentavos(bonuses - bonusTax)

  return {
    period,
    basic: scaled(lines.basic),
    allowance: scaled(lines.allowance),
    deMinimis: scaled(lines.deMinimis),
    bonuses,
    gross,
    sss,
    philhealth,
    pagibig,
    tax,
    bonusTax,
    totalDeductions,
    net,
    netBonuses,
    netRegular: roundToCentavos(net - netBonuses),
  }
}
