import type { Option } from '@/components/shared/SelectField.tsx'
import type { DayCount } from '@/engine/dates.ts'
import { daysPerYearLabel } from '@/lib/dayCountLabel.ts'

/** The ways a day count can go: every calendar day, or the days of a Monday to Friday or Monday to Saturday week. */
export const DAY_COUNT_OPTIONS: Array<Option<DayCount>> = [
  { value: 'calendar', label: `Calendar days, ${daysPerYearLabel('calendar')}` },
  { value: 'mon-fri', label: `Mon–Fri, ${daysPerYearLabel('mon-fri')}` },
  { value: 'mon-sat', label: `Mon–Sat, ${daysPerYearLabel('mon-sat')}` },
]
