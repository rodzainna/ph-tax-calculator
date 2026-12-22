/** Calendar helpers on plain ISO dates so time zones never shift a day; months worked are fractional (days worked over days in the month). */
export interface CalendarDate {
  year: number
  month: number // 1-12
  day: number // 1-31
}

export function parseIsoDate(text: string): CalendarDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!match) throw new RangeError(`"${text}" is not a date in YYYY-MM-DD form`)
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
  if (date.month < 1 || date.month > 12 || date.day < 1 || date.day > daysInMonth(date.year, date.month)) {
    throw new RangeError(`"${text}" is not a real calendar date`)
  }
  return date
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Compares two dates: negative if a is before b, 0 if equal, positive if after. */
export function compareDates(a: CalendarDate, b: CalendarDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day
}

export const startOfYear = (year: number): CalendarDate => ({ year, month: 1, day: 1 })
export const endOfYear = (year: number): CalendarDate => ({ year, month: 12, day: 31 })

/** Months worked from `start` to `end`, both days included; part of a month is days covered over days in it (16-31 March is 16/31). */
export function monthsBetween(start: CalendarDate, end: CalendarDate): number {
  if (compareDates(end, start) < 0) return 0
  let total = 0
  let year = start.year
  let month = start.month
  while (year < end.year || (year === end.year && month <= end.month)) {
    const length = daysInMonth(year, month)
    const first = year === start.year && month === start.month ? start.day : 1
    const last = year === end.year && month === end.month ? end.day : length
    total += (last - first + 1) / length
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
  return total
}

/** How part of a month is counted: by calendar days, or by the days of a work week. */
export type DayCount = 'calendar' | 'mon-fri' | 'mon-sat'

export type WorkWeek = Exclude<DayCount, 'calendar'>

/** Every day of the year counts, so the days a year are the 365 of a common year. */
export const CALENDAR_DAYS_PER_YEAR = 365

/** The days a year that payroll divides a month's pay into, and so the days a year each work week is paid over. */
export const WORK_DAYS_PER_YEAR: Record<WorkWeek, number> = { 'mon-fri': 261, 'mon-sat': 313 }

/** The days a year a count divides a month's pay into. */
export function daysPerYear(dayCount: DayCount): number {
  return dayCount === 'calendar' ? CALENDAR_DAYS_PER_YEAR : WORK_DAYS_PER_YEAR[dayCount]
}

/** Weekdays that are not worked, as `Date.getUTCDay()` numbers (Sunday is 0, Saturday is 6). */
const DAYS_OFF: Record<WorkWeek, readonly number[]> = { 'mon-fri': [0, 6], 'mon-sat': [0] }

export const MONTHS_PER_YEAR = 12
const MS_PER_DAY = 24 * 60 * 60 * 1000

/** The days from `start` to `end`, both included, that fall on a worked weekday. */
export function workDaysBetween(start: CalendarDate, end: CalendarDate, workWeek: WorkWeek): number {
  if (compareDates(end, start) < 0) return 0
  const daysOff = DAYS_OFF[workWeek]
  const last = Date.UTC(end.year, end.month - 1, end.day)
  let worked = 0
  for (let day = Date.UTC(start.year, start.month - 1, start.day); day <= last; day += MS_PER_DAY) {
    if (!daysOff.includes(new Date(day).getUTCDay())) worked += 1
  }
  return worked
}

export interface WorkedMonthsInput {
  year: number
  /** First day of the job, if it started this year or later. Blank means since before the year. */
  startDate?: string
  /** Last day counted. Defaults to the end of the year. */
  endDate?: string
  /** How part of a month is counted. Defaults to calendar days. */
  dayCount?: DayCount
}

/** Months worked inside the tax year, from Jan 1 (or the start date) to the end date, capped at Dec 31. */
export function monthsWorkedInYear({ year, startDate, endDate, dayCount = 'calendar' }: WorkedMonthsInput): number {
  const yearStart = startOfYear(year)
  const yearEnd = endOfYear(year)
  const start = startDate ? parseIsoDate(startDate) : yearStart
  const end = endDate ? parseIsoDate(endDate) : yearEnd
  const from = compareDates(start, yearStart) < 0 ? yearStart : start
  const to = compareDates(end, yearEnd) > 0 ? yearEnd : end
  if (dayCount === 'calendar') return monthsBetween(from, to)
  // Work days over the days a year payroll pays for. A year with an extra work day still counts as 12 months.
  const share = workDaysBetween(from, to, dayCount) / WORK_DAYS_PER_YEAR[dayCount]
  return Math.min(MONTHS_PER_YEAR, share * MONTHS_PER_YEAR)
}
