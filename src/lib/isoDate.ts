import { parseIsoDate } from '@/engine/dates.ts'

/** Conversions between ISO dates (YYYY-MM-DD) and the local-time `Date` the calendar works with, so no time zone moves a day. */

const dateFormatter = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })

/** The local-time date for an ISO date. */
export function isoToDate(iso: string): Date {
  const { year, month, day } = parseIsoDate(iso)
  return new Date(year, month - 1, day)
}

/** The ISO date for the day a local-time `Date` falls on. */
export function dateToIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** A date as people read it: "Sep 8, 2026". */
export function formatDate(iso: string): string {
  return dateFormatter.format(isoToDate(iso))
}
