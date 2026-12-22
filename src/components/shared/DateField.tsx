import { useState } from 'react'
import { CalendarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { dateToIso, formatDate, isoToDate } from '@/lib/isoDate.ts'

interface Props {
  id: string
  /** The id of the label, so a screen reader announces the label and the chosen date together. */
  labelId?: string
  /** The saved date (YYYY-MM-DD), or '' when there is none. */
  value: string
  /** Shown while `value` is empty, for example January 1. */
  fallback?: string
  /** The earliest and latest date that can be picked (YYYY-MM-DD). */
  min: string
  max: string
  /** Called with the picked date. */
  onCommit: (iso: string) => void
}

/** A button showing the date, that opens a calendar limited to `min` to `max`. */
export default function DateField({ id, labelId, value, fallback = '', min, max, onCommit }: Props) {
  const [open, setOpen] = useState(false)
  const shown = value || fallback
  const minDate = isoToDate(min)
  const maxDate = isoToDate(max)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-labelledby={labelId ? `${labelId} ${id}-value` : undefined}
          className="h-10 w-full justify-between rounded-lg border-input px-2.5 text-base font-normal md:text-sm dark:bg-input/30"
        >
          <span id={`${id}-value`}>{shown ? formatDate(shown) : 'Pick a date'}</span>
          <CalendarIcon className="text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          required
          autoFocus
          selected={shown ? isoToDate(shown) : undefined}
          defaultMonth={shown ? isoToDate(shown) : minDate}
          startMonth={minDate}
          endMonth={maxDate}
          disabled={[{ before: minDate }, { after: maxDate }]}
          onSelect={(date) => {
            onCommit(dateToIso(date))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
