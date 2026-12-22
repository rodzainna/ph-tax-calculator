import type { ReactNode } from 'react'
import MoneyRow from '@/components/shared/MoneyRow.tsx'
import PesoAmount from '@/components/shared/PesoAmount.tsx'
import { ReceiptRule } from '@/components/shared/AppCard.tsx'
import type { EmployeeRates } from '@/engine/contributions.ts'
import type { Payslip } from '@/lib/payslip.ts'
import { formatPeso, formatRate } from '@/lib/peso.ts'
import { cn } from '@/lib/utils'
import { takeHomeLabel } from './payslipView.ts'

interface Props {
  slip: Payslip
  isSelfEmployed: boolean
  /** The rate shown next to each contribution. Not for the self-employed, who pay differently. */
  rates: EmployeeRates | null
  /** One day's pay, and the days a year it was divided by in words. Not for the self-employed, who have no salary. */
  daily: { amount: number; basis: string } | null
  children?: ReactNode
}

/** The most characters the net pay can have at full size. */
const NET_FITS_AT_FULL_SIZE = 15

/** An amount in the billions steps down a size, so it still fits a very narrow screen. */
const netSize = (amount: string): string => (amount.length > NET_FITS_AT_FULL_SIZE ? 'text-xl' : 'text-2xl')

function grossHint(isSelfEmployed: boolean, hasBonuses: boolean): string {
  if (isSelfEmployed) return 'What you receive, before any deduction.'
  const parts = hasBonuses
    ? 'allowances, de minimis benefits and the 13th month and bonuses'
    : 'allowances and de minimis benefits'
  return `Basic salary plus ${parts}, before any deduction.`
}

const WITHHOLDING_CAVEAT = "An employer's actual withholding can differ a little."

function taxHint(slip: Payslip): string {
  if (slip.period !== 'annual') {
    return `Your annual income tax divided by 12 (and by 2 for a cutoff). ${WITHHOLDING_CAVEAT}`
  }
  const bonusPart =
    slip.bonusTax > 0 ? `, ${formatPeso(slip.bonusTax)} of it caused by your 13th month and bonuses` : ''
  return `Your income tax for the year${bonusPart}. ${WITHHOLDING_CAVEAT}`
}

/** The payslip itself: what comes in, what comes off, and what is left. */
export default function PayslipBody({ slip, isSelfEmployed, rates, daily, children }: Props) {
  const hasBonuses = slip.bonuses > 0
  // The self-employed only see the contributions they added.
  const showSss = !isSelfEmployed || slip.sss > 0
  const showPhilhealth = !isSelfEmployed || slip.philhealth > 0
  const showPagibig = !isSelfEmployed || slip.pagibig > 0

  return (
    <div className="mt-4 space-y-4" aria-live="polite">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">{takeHomeLabel(isSelfEmployed, slip.period)}</p>
        <p className="text-4xl font-semibold tracking-tight text-net">
          <PesoAmount value={slip.net} size="hero" plain />
        </p>
        {/* The year's total is split into the ordinary months and the 13th month, after the tax it causes. */}
        {hasBonuses ? (
          <dl className="space-y-1 pt-2">
            <MoneyRow label="12 months of pay" amount={slip.netRegular} />
            <MoneyRow
              label="13th month & bonuses"
              hint="What reaches you from them, after the tax they cause."
              amount={slip.netBonuses}
            />
          </dl>
        ) : null}
      </div>

      <ReceiptRule />

      <dl className="space-y-2">
        {isSelfEmployed ? null : <MoneyRow label="Basic salary" amount={slip.basic} />}
        {slip.allowance > 0 ? <MoneyRow label="Taxable allowance" amount={slip.allowance} sign="plus" /> : null}
        {slip.deMinimis > 0 ? <MoneyRow label="De minimis" amount={slip.deMinimis} sign="plus" /> : null}
        {hasBonuses ? <MoneyRow label="13th month & bonuses" amount={slip.bonuses} sign="plus" /> : null}
        <MoneyRow
          strong
          label={isSelfEmployed ? 'Gross income' : 'Gross pay'}
          amount={slip.gross}
          hint={grossHint(isSelfEmployed, hasBonuses)}
        />
      </dl>

      {daily ? (
        <p className="text-xs text-muted-foreground">
          Daily rate <span className="font-mono text-[0.92em]">{formatPeso(daily.amount)}</span> · basic × 12 ÷{' '}
          {daily.basis}
        </p>
      ) : null}

      <ReceiptRule />

      <dl className="space-y-2">
        {showSss ? (
          <MoneyRow
            tone="deduction"
            label="SSS"
            tag={rates ? formatRate(rates.sss) : undefined}
            amount={slip.sss}
            sign="minus"
          />
        ) : null}
        {showPhilhealth ? (
          <MoneyRow
            tone="deduction"
            label="PhilHealth"
            tag={rates ? formatRate(rates.philhealth) : undefined}
            amount={slip.philhealth}
            sign="minus"
          />
        ) : null}
        {showPagibig ? (
          <MoneyRow
            tone="deduction"
            label="Pag-IBIG"
            tag={rates ? formatRate(rates.pagibig) : undefined}
            amount={slip.pagibig}
            sign="minus"
          />
        ) : null}
        <MoneyRow
          tone="deduction"
          label={isSelfEmployed ? 'Income tax' : 'Withholding tax'}
          amount={slip.tax}
          sign="minus"
          hint={taxHint(slip)}
        />
        <MoneyRow strong tone="deduction" label="Total deductions" amount={slip.totalDeductions} sign="minus" />
      </dl>

      <ReceiptRule />

      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-base font-semibold">{isSelfEmployed ? 'Net income' : 'Net pay'}</p>
        <p className={cn('ml-auto font-mono font-semibold tabular-nums text-net', netSize(formatPeso(slip.net)))}>
          {formatPeso(slip.net)}
        </p>
      </div>

      {children}
    </div>
  )
}
