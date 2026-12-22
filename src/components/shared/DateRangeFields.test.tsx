// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { stubRadixDomApis } from '@/test/radixStubs.ts'
import DateRangeFields from './DateRangeFields.tsx'

let restoreDom: () => void
beforeAll(() => {
  restoreDom = stubRadixDomApis()
})
afterAll(() => restoreDom())
afterEach(cleanup)

const show = (props: Partial<React.ComponentProps<typeof DateRangeFields>> = {}) => {
  const onChange = vi.fn()
  render(<DateRangeFields idSuffix="1" year={2026} startDate="" endDate="" onChange={onChange} {...props} />)
  return onChange
}

const from = () => screen.getByRole('button', { name: /^From/ })
const to = () => screen.getByRole('button', { name: /^To/ })
const day = (name: RegExp) => within(screen.getByRole('dialog')).getByRole('button', { name })

describe('DateRangeFields', () => {
  it('shows a blank start as January 1 and a blank end as December 31 of the year', () => {
    show({ year: 2025 })
    expect(from().textContent).toBe('Jan 1, 2025')
    expect(to().textContent).toBe('Dec 31, 2025')
  })

  it('shows a saved start and end', () => {
    show({ startDate: '2026-09-07', endDate: '2026-11-20' })
    expect(from().textContent).toBe('Sep 7, 2026')
    expect(to().textContent).toBe('Nov 20, 2026')
  })

  it('has no "Present" box or open-ended switch: the end is always a date that can be picked', async () => {
    show()
    expect(screen.queryByText('Present')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
    await userEvent.setup().click(to())
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('saves a picked start date, and January 1 as a blank start', async () => {
    const user = userEvent.setup()
    const onChange = show({ startDate: '2026-01-15' })
    await user.click(from())
    await user.click(day(/January 20th, 2026/))
    expect(onChange).toHaveBeenLastCalledWith({ startDate: '2026-01-20' })
    await user.click(from())
    await user.click(day(/January 1st, 2026/))
    expect(onChange).toHaveBeenLastCalledWith({ startDate: '' })
  })

  it('saves a picked end date, and December 31 as a blank end', async () => {
    const user = userEvent.setup()
    const onChange = show({ endDate: '2026-12-15' })
    await user.click(to())
    await user.click(day(/December 30th, 2026/))
    expect(onChange).toHaveBeenLastCalledWith({ endDate: '2026-12-30' })
    await user.click(to())
    await user.click(day(/December 31st, 2026/))
    expect(onChange).toHaveBeenLastCalledWith({ endDate: '' })
  })

  it('does not offer an end before the start, or a start after the end', async () => {
    const user = userEvent.setup()
    show({ startDate: '2026-09-07', endDate: '2026-09-20' })
    await user.click(to())
    expect((day(/September 6th, 2026/) as HTMLButtonElement).disabled).toBe(true)
    expect((day(/September 7th, 2026/) as HTMLButtonElement).disabled).toBe(false)
    await user.keyboard('{Escape}')
    await user.click(from())
    expect((day(/September 21st, 2026/) as HTMLButtonElement).disabled).toBe(true)
    expect((day(/September 20th, 2026/) as HTMLButtonElement).disabled).toBe(false)
  })

  it('uses the suffix to keep the ids apart for each employer', () => {
    show({ idSuffix: 7 })
    expect(from().id).toBe('from-7')
    expect(to().id).toBe('to-7')
  })
})
