import type { AnnualReturnResult } from '../engine/annualReturn.ts'
import { roundToCentavos } from '../engine/money.ts'
import type { EmployerDetail } from './computeScenario.ts'

/**
 * What is left of the year's pay after contributions and the year's income tax, or null when there is business income.
 * Business income has expenses and other taxes that this does not know, so no take-home is given for it.
 * Pay is each job's total pay, so tax-free de minimis benefits count as received.
 */
export function annualNetPay(result: AnnualReturnResult, details: readonly EmployerDetail[]): number | null {
  const { compensation } = result
  if (!compensation || result.business || result.graduatedBusiness || details.length === 0) return null
  const received = details.reduce((sum, job) => sum + job.totalPay, 0)
  return roundToCentavos(received - compensation.totalMandatoryContributions - result.totalTaxDue)
}
