// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { stubRadixDomApis } from '@/test/radixStubs.ts'
import DateField from './DateField.tsx'

let restoreDom: () => void
beforeAll(() => {
  restoreDom = stubRadixDomApis()
})
afterAll(() => restoreDom())
afterEach(cleanup)

const show = (props: Partial<React.ComponentProps<typeof DateField>> = {}) => {
  const onCommit = vi.fn()
  render(
    <>
      <label id="d-label" htmlFor="d">
        Date
      </label>
      <DateField id="d" labelId="d-label" value="" min="2026-01-01" max="2026-12-31" onCommit={onCommit} {...props} />
    </>,
  )
  return onCommit
}

const trigger = (name: string | RegExp = /^Date/) => screen.getByRole('button', { name })
const day = (name: RegExp) => within(screen.getByRole('dialog')).getByRole('button', { name })

describe('DateField', () => {
  it('shows the saved date, or the fallback when there is none, with its label', () => {
    show({ value: '2026-03-05', fallback: '2026-01-01' })
    expect(trigger().textContent).toBe('Mar 5, 2026')
    expect(trigger('Date Mar 5, 2026')).toBeTruthy()
    cleanup()
    show({ value: '', fallback: '2026-12-31' })
    expect(trigger().textContent).toBe('Dec 31, 2026')
  })

  it('opens a calendar on the saved month, with the saved day picked', async () => {
    show({ value: '2026-09-08' })
    await userEvent.setup().click(trigger())
    expect(screen.getByRole('dialog').textContent).toContain('September 2026')
    expect(
      day(/September 8th, 2026/)
        .closest('td')
        ?.getAttribute('aria-selected'),
    ).toBe('true')
  })

  it('saves the day that is clicked, and closes', async () => {
    const user = userEvent.setup()
    const onCommit = show({ value: '2026-09-08' })
    await user.click(trigger())
    await user.click(day(/September 30th, 2026/))
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('2026-09-30')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('still saves the day that is already picked, rather than clearing it', async () => {
    const user = userEvent.setup()
    const onCommit = show({ value: '2026-09-08' })
    await user.click(trigger())
    await user.click(day(/September 8th, 2026/))
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('2026-09-08')
  })

  it('starts on the earliest month when nothing is saved and there is no fallback', async () => {
    show({ min: '2026-03-10' })
    expect(trigger().textContent).toBe('Pick a date')
    await userEvent.setup().click(trigger())
    expect(screen.getByRole('dialog').textContent).toContain('March 2026')
  })

  it('does not let a day outside the range be picked', async () => {
    const user = userEvent.setup()
    const onCommit = show({ value: '2026-09-15', min: '2026-09-10', max: '2026-09-20' })
    await user.click(trigger())
    expect((day(/September 9th, 2026/) as HTMLButtonElement).disabled).toBe(true)
    expect((day(/September 21st, 2026/) as HTMLButtonElement).disabled).toBe(true)
    expect((day(/September 10th, 2026/) as HTMLButtonElement).disabled).toBe(false)
    await user.click(day(/September 9th, 2026/))
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('stops the month arrows at the ends of the range', async () => {
    const user = userEvent.setup()
    show({ value: '2026-12-15', min: '2026-01-01', max: '2026-12-31' })
    await user.click(trigger())
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByRole('button', { name: /next month/i }).getAttribute('aria-disabled')).toBe('true')
    expect(dialog.getByRole('button', { name: /previous month/i }).getAttribute('aria-disabled')).toBeNull()
  })
})
