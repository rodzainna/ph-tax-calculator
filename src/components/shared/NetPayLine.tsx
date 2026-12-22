import LabelWithTip from '@/components/shared/LabelWithTip.tsx'
import { formatPeso } from '@/lib/peso.ts'
import { cn } from '@/lib/utils'

interface Props {
  label: string
  amount: number
  /** The explanation shown in an ⓘ next to the label. Leave out for none. */
  hint?: string
}

/** The most characters the net pay can have at full size. */
const NET_FITS_AT_FULL_SIZE = 15

/** An amount in the billions steps down a size, so it still fits a very narrow screen. */
const netSize = (amount: string): string => (amount.length > NET_FITS_AT_FULL_SIZE ? 'text-xl' : 'text-2xl')

/** The last line of a payslip: what is left, large and in the net colour. */
export default function NetPayLine({ label, amount, hint }: Props) {
  const text = formatPeso(amount)
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
      <p className="text-base font-semibold">{hint ? <LabelWithTip label={label} hint={hint} /> : label}</p>
      <p className={cn('ml-auto font-mono font-semibold tabular-nums text-net', netSize(text))}>{text}</p>
    </div>
  )
}
