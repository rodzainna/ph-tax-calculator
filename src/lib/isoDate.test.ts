import { describe, expect, it } from 'vitest'
import { dateToIso, formatDate, isoToDate } from './isoDate.ts'

describe('isoToDate and dateToIso', () => {
  it('round-trip every day of a leap and a common year', () => {
    for (const year of [2024, 2026]) {
      for (
        let day = new Date(year, 0, 1);
        day.getFullYear() === year;
        day = new Date(year, day.getMonth(), day.getDate() + 1)
      ) {
        expect(isoToDate(dateToIso(day)).getTime()).toBe(day.getTime())
      }
    }
  })

  it('reads an ISO date as that calendar day, at local midnight', () => {
    const date = isoToDate('2026-12-31')
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 11, 31, 0])
  })

  it('pads the month and day', () => {
    expect(dateToIso(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('formatDate', () => {
  it('writes the month short, then day and year', () => {
    expect(formatDate('2026-09-08')).toBe('Sep 8, 2026')
    expect(formatDate('2026-12-31')).toBe('Dec 31, 2026')
  })
})
