// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { DayCount } from '@/engine/dates.ts'
import { initialMonthlyForm, monthlyOutcome, type MonthlyInput } from '@/lib/monthlyOutcome.ts'
import { payslipFor } from '@/lib/payslip.ts'
import { formatPeso } from '@/lib/peso.ts'
import type { Taxpayer } from '@/lib/taxpayer.ts'
import PayslipCard from './PayslipCard.tsx'

afterEach(cleanup)

const EMPLOYEE: Taxpayer = { type: 'employee', method: 'graduated' }
const SELF_EMPLOYED: Taxpayer = { type: 'self-employed', method: 'graduated' }

const card = (
  taxpayer: Taxpayer,
  basic = '35000',
  typed: Partial<MonthlyInput> = {},
  dayCount: DayCount = 'calendar',
) => (
  <MemoryRouter>
    <TooltipProvider>
      <PayslipCard
        year={2026}
        outcome={monthlyOutcome({ ...initialMonthlyForm(2026), taxpayer, basic, bonus: basic, ...typed })}
        taxpayer={taxpayer}
        minimumWage={typed.minimumWage ?? false}
        dayCount={dayCount}
      />
    </TooltipProvider>
  </MemoryRouter>
)

const DE_MINIMIS_NOTE =
  "Non-taxable allowances are treated as fully tax-free. This app doesn't check them against the legal limits for de minimis benefits, so your tax could be higher than shown."

const period = () => screen.getByRole('radio', { checked: true }).textContent

describe('the year view with a 13th month', () => {
  const openYear = () => userEvent.setup().click(screen.getByRole('radio', { name: 'Annual' }))
  // A label's last word sits in its own span (see LabelWithTip), so rows are found by the whole label.
  // A row is found by its whole label, since a label's last word sits in its own span (see LabelWithTip).
  // The 13th month has two rows, the share of the take-home first and the line of the slip after it.
  const findRow = (label: string, nth = 0) =>
    [...document.querySelectorAll('dt')].filter((dt) => dt.textContent?.startsWith(label))[nth]?.parentElement ?? null
  const takeHomeShare = (label: string) => findRow(label, 0)!.textContent
  const row = (label: string) => findRow(label)!.textContent
  // 35,000 a month with a 150,000 bonus: the bonus causes 11,305 of the year's 31,720 tax.
  const withBonus = () => render(card(EMPLOYEE, '35000', { bonus: '150000' }))

  it('counts the 13th month in the gross and the net, so the slip adds up', async () => {
    withBonus()
    await openYear()
    expect(findRow('13th month & bonuses', 1)!.textContent).toContain('plus ₱150,000.00')
    expect(row('Gross pay')).toContain('₱570,000.00')
    expect(row('Withholding tax')).toContain('₱31,720.00')
    expect(screen.getByText('Net pay').nextElementSibling!.textContent).toBe('₱504,380.00')
    // the headline and the phone bar both show the year's total
    const shown = screen.getAllByText('Take-home pay per year').map((label) => label.nextElementSibling!.textContent)
    expect(shown).toEqual(['₱504,380.00', '₱504,380.00'])
  })

  it('splits the year into the twelve months and the 13th month after its tax, under the headline', async () => {
    withBonus()
    await openYear()
    expect(takeHomeShare('12 months of pay')).toContain('₱365,685.00')
    expect(takeHomeShare('13th month & bonuses')).toContain('₱138,695.00')
    // the note on tax is a tip, so it does not take a line of its own
    const share = findRow('13th month & bonuses', 0)!
    expect(share.querySelector('button[aria-label="More about 13th month & bonuses"]')).not.toBeNull()
    expect(share.textContent).not.toContain('after the tax they cause')
  })

  it('shows neither the row nor the split when there is no 13th month', async () => {
    render(card(EMPLOYEE, '35000', { bonus: '0' }))
    await openYear()
    expect(findRow('13th month & bonuses')).toBeNull()
    expect(findRow('12 months of pay')).toBeNull()
  })

  it('keeps the 13th month out of the month and the cutoff', async () => {
    withBonus()
    for (const view of ['Monthly', 'Cutoff']) {
      await userEvent.setup().click(screen.getByRole('radio', { name: view }))
      expect(findRow('13th month & bonuses')).toBeNull()
      expect(findRow('12 months of pay')).toBeNull()
    }
  })
})

describe('how the payslip says its tax was worked out', () => {
  const choose = (name: string) => userEvent.setup().click(screen.getByRole('radio', { name }))
  const note = () => screen.getByRole('link', { name: 'Annual page' }).closest('p')!.textContent
  const typed = (bonus: string) => ({ ...initialMonthlyForm(2026), taxpayer: EMPLOYEE, basic: '61111', bonus })

  it('says divided by 12 on the month and the cutoff', async () => {
    render(card(EMPLOYEE, '61111', { bonus: '133333' }))
    expect(note()).toContain("Tax is the year's tax divided by 12")
    await choose('Cutoff')
    expect(note()).toContain('A cutoff is half a month')
    expect(note()).toContain("Tax is the year's tax divided by 12")
  })

  it('on the year, shows the whole tax and names the part the bonuses cause', async () => {
    const outcome = monthlyOutcome(typed('133333'))
    if (!outcome.ok) throw new Error(outcome.message)
    const { taxYearly, taxOnBonuses, thirteenthMonth } = outcome.result
    expect(taxOnBonuses).toBeGreaterThan(0)
    render(card(EMPLOYEE, '61111', { bonus: '133333' }))
    await choose('Annual')
    expect(note()).not.toContain('divided by 12')
    expect(note()).toContain(`The tax above is the whole year's tax. ${formatPeso(taxOnBonuses)} of it is caused`)
    expect(note()).toContain(`they reach you as ${formatPeso(thirteenthMonth - taxOnBonuses)}`)
    expect(payslipFor(outcome.result, outcome.lines, 'annual').tax).toBeCloseTo(taxYearly, 2)
  })

  it('on the year with tax-free bonuses, says the line is the whole year’s tax', async () => {
    render(card(EMPLOYEE, '61111', { bonus: '41111' }))
    await choose('Annual')
    expect(note()).toContain("The tax above is the whole year's tax")
    expect(note()).not.toContain('divided by 12')
  })
})

describe('PayslipCard', () => {
  it('offers a cutoff to an employee, and shows it when chosen', async () => {
    const user = userEvent.setup()
    render(card(EMPLOYEE))
    await user.click(screen.getByRole('radio', { name: 'Cutoff' }))
    expect(period()).toBe('Cutoff')
    // once as the headline and once on the phone bar
    expect(screen.getAllByText('Take-home pay per cutoff')).toHaveLength(2)
  })

  it('has no cutoff for the self-employed, and falls back to the month if one was chosen', async () => {
    const user = userEvent.setup()
    const { rerender } = render(card(EMPLOYEE))
    await user.click(screen.getByRole('radio', { name: 'Cutoff' }))

    rerender(card(SELF_EMPLOYED))
    expect(screen.queryByRole('radio', { name: 'Cutoff' })).toBeNull()
    expect(period()).toBe('Monthly')
    expect(screen.getAllByText('Take-home income per month')).toHaveLength(2)
  })

  it('keeps the annual view when switching to the self-employed', async () => {
    const user = userEvent.setup()
    const { rerender } = render(card(EMPLOYEE))
    await user.click(screen.getByRole('radio', { name: 'Annual' }))
    rerender(card(SELF_EMPLOYED))
    expect(period()).toBe('Annual')
  })

  it.each([
    ['35000', 'text-2xl'],
    ['999999999', 'text-xl'],
  ])("sizes the year's net pay row for a monthly salary of %s with %s", async (basic, size) => {
    render(card(EMPLOYEE, basic))
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Annual' }))
    const amount = screen.getByText('Net pay').nextElementSibling as HTMLElement
    expect(amount.classList.contains(size)).toBe(true)
  })

  it.each(['Monthly', 'Cutoff', 'Annual'])(
    'says the legal limits on non-taxable allowances are not checked, in the %s view',
    async (view) => {
      render(card(EMPLOYEE, '35000', { deMinimis: '2000' }))
      await userEvent.setup().click(screen.getByRole('radio', { name: view }))
      expect(screen.getByText(DE_MINIMIS_NOTE)).toBeTruthy()
    },
  )

  it.each<[string, Taxpayer, Partial<MonthlyInput>]>([
    ['no non-taxable allowance is typed', EMPLOYEE, { deMinimis: '' }],
    ['the non-taxable allowance is zero', EMPLOYEE, { deMinimis: '0' }],
    ['an amount is left over from before switching to self-employed', SELF_EMPLOYED, { deMinimis: '2000' }],
    ['all the pay of a minimum wage earner is already exempt', EMPLOYEE, { deMinimis: '2000', minimumWage: true }],
  ])('has no note about legal limits when %s', (_case, taxpayer, typed) => {
    render(card(taxpayer, '35000', typed))
    expect(screen.getByText(/^Net (pay|income)$/)).toBeTruthy()
    expect(screen.queryByText(DE_MINIMIS_NOTE)).toBeNull()
  })

  it('keeps the warning about contributions above the pay ahead of the note about legal limits', () => {
    render(card(EMPLOYEE, '100', { deMinimis: '1', bonus: '' }))
    const warning = screen.getByText(/SSS and PhilHealth have minimum contributions/)
    const note = screen.getByText(DE_MINIMIS_NOTE)
    expect(warning.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows what went wrong instead of a payslip', () => {
    render(card(EMPLOYEE, '35,000x'))
    expect(screen.getByText('One of the amounts is not a valid number.')).toBeTruthy()
    expect(screen.queryByText('Net pay')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Payslip' })).toBeNull()
  })
})

describe('the daily rate on the payslip', () => {
  const daily = () => screen.queryByText(/^Daily rate/)?.textContent ?? null

  it('shows an employee one day of pay, and what it was divided by', () => {
    render(card(EMPLOYEE, '30000', {}, 'mon-fri'))
    expect(daily()).toBe('Daily rate ₱1,379.31 · basic × 12 ÷ 261 work days a year')
  })

  it('follows the choice of days a year', () => {
    render(card(EMPLOYEE, '30000', {}, 'mon-sat'))
    expect(daily()).toBe('Daily rate ₱1,150.16 · basic × 12 ÷ 313 work days a year')
    cleanup()
    render(card(EMPLOYEE, '30000', {}, 'calendar'))
    expect(daily()).toBe('Daily rate ₱986.30 · basic × 12 ÷ 365 days a year')
  })

  it('is the same on the month, the cutoff and the year', async () => {
    const user = userEvent.setup()
    render(card(EMPLOYEE, '30000', {}, 'mon-fri'))
    for (const name of ['Cutoff', 'Annual', 'Monthly']) {
      await user.click(screen.getByRole('radio', { name }))
      expect(daily()).toContain('₱1,379.31')
    }
  })

  it('is left off for the self-employed, and until a salary is typed', () => {
    render(card(SELF_EMPLOYED, '30000', {}, 'mon-fri'))
    expect(daily()).toBeNull()
    cleanup()
    render(card(EMPLOYEE, '', {}, 'mon-fri'))
    expect(daily()).toBeNull()
  })
})
