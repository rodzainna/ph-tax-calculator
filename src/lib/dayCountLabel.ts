import { daysPerYear, type DayCount } from '../engine/dates.ts'

/** The days a year of a count in words: "365 days a year" or "261 work days a year". */
export function daysPerYearLabel(dayCount: DayCount): string {
  const unit = dayCount === 'calendar' ? 'days' : 'work days'
  return `${daysPerYear(dayCount)} ${unit} a year`
}
