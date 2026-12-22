import { describe, expect, it } from 'vitest'
import { daysPerYearLabel } from './dayCountLabel.ts'

describe('daysPerYearLabel', () => {
  it('says every day of a calendar count, and work days of a work week', () => {
    expect(daysPerYearLabel('calendar')).toBe('365 days a year')
    expect(daysPerYearLabel('mon-fri')).toBe('261 work days a year')
    expect(daysPerYearLabel('mon-sat')).toBe('313 work days a year')
  })
})
