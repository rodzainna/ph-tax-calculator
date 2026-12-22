import { describe, expect, it } from 'vitest'
import { monthlyPay } from '../engine/monthlyPay.ts'
import { annualNetPay } from './annualNetPay.ts'
import { computeScenario } from './computeScenario.ts'
import { payslipFor } from './payslip.ts'
import { initialForm, withTaxpayer, yearEndScenario, type EmployerState, type FormState } from './yearForm.ts'

/** A 2026 full-year form for one employer paid 143,000 a month. */
function salaryForm(employer: Partial<EmployerState> = {}): FormState {
  const base = initialForm()
  return {
    ...base,
    year: 2026,
    asOf: '2026-12-31',
    employers: [{ ...base.employers[0]!, basic: '143000', ...employer }],
  }
}

function netPayOf(form: FormState): number | null {
  const outcome = computeScenario(form, yearEndScenario(form.year))
  if (!outcome.ok) throw new Error(outcome.message)
  return annualNetPay(outcome.result, outcome.details)
}

describe('annualNetPay', () => {
  it('is the pay and the 13th month, less contributions and the whole year’s tax', () => {
    // 1,716,000 pay + 143,000 13th month - 53,400 contributions - 331,400 tax
    expect(netPayOf(salaryForm())).toBe(1_474_200)
  })

  it('leaves out an unpaid 13th month and the tax it would have caused', () => {
    // 1,716,000 - 53,400 - 318,150 tax
    expect(netPayOf(salaryForm({ thirteenthMode: 'unpaid' }))).toBe(1_344_450)
  })

  it('counts tax-free de minimis benefits as received', () => {
    const form = salaryForm({ hasDeMinimis: true, deMinimis: [{ id: 1, label: '', amount: '7000', per: 'month' }] })
    expect(netPayOf(form)).toBe(1_474_200 + 84_000)
  })

  it('does not change with the tax already withheld', () => {
    expect(netPayOf(salaryForm({ taxWithheld: '200000' }))).toBe(1_474_200)
  })

  it('is the same as the Monthly page’s year view for the same salary', () => {
    const monthly = monthlyPay({ year: 2026, monthlyBasic: 143_000 })
    const slip = payslipFor(monthly, { basic: 143_000, allowance: 0, deMinimis: 0 }, 'annual')
    expect(netPayOf(salaryForm())).toBe(slip.net)
  })

  it('adds up the jobs', () => {
    const form = salaryForm()
    const second: EmployerState = { ...form.employers[0]!, id: 2, basic: '30000' }
    const outcome = computeScenario({ ...form, employers: [form.employers[0]!, second] }, yearEndScenario(2026))
    if (!outcome.ok) throw new Error(outcome.message)
    const pay = outcome.details.reduce((sum, job) => sum + job.totalPay, 0)
    const taken = outcome.result.compensation!.totalMandatoryContributions + outcome.result.totalTaxDue
    expect(annualNetPay(outcome.result, outcome.details)).toBe(pay - taken)
  })

  it('is not given when there is business income', () => {
    for (const method of ['eight-percent', 'graduated'] as const) {
      const mixed = withTaxpayer(salaryForm(), { type: 'mixed', method })
      const business = { ...mixed.business, amount: '50000', frequency: 'month' as const }
      expect(netPayOf({ ...mixed, business })).toBeNull()
    }
  })
})
