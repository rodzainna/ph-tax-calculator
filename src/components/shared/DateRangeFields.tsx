import DateField from '@/components/shared/DateField.tsx'
import { Label } from '@/components/ui/label'

interface Props {
  /** Makes the field ids unique, for example the employer id. */
  idSuffix: string | number
  year: number
  startDate: string
  endDate: string
  onChange: (patch: { startDate?: string; endDate?: string }) => void
}

/** "From" and "To" as two grid cells. A blank start is Jan 1 and a blank end is Dec 31 of the tax year. */
export default function DateRangeFields({ idSuffix, year, startDate, endDate, onChange }: Props) {
  const jan1 = `${year}-01-01`
  const dec31 = `${year}-12-31`
  const fromId = `from-${idSuffix}`
  const toId = `to-${idSuffix}`
  // Each date can only be picked on the right side of the other.
  const from = startDate || jan1
  const to = endDate || dec31

  return (
    <>
      <div className="space-y-1">
        <Label id={`${fromId}-label`} htmlFor={fromId}>
          From
        </Label>
        <DateField
          id={fromId}
          labelId={`${fromId}-label`}
          value={startDate}
          fallback={jan1}
          min={jan1}
          max={to}
          onCommit={(iso) => onChange({ startDate: iso === jan1 ? '' : iso })}
        />
      </div>
      <div className="space-y-1">
        <Label id={`${toId}-label`} htmlFor={toId}>
          To
        </Label>
        <DateField
          id={toId}
          labelId={`${toId}-label`}
          value={endDate}
          fallback={dec31}
          min={from}
          max={dec31}
          onCommit={(iso) => onChange({ endDate: iso === dec31 ? '' : iso })}
        />
      </div>
    </>
  )
}
