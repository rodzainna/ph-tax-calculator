// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ReceiptCard, SoftCard } from '@/components/shared/AppCard.tsx'
import { TooltipProvider } from '@/components/ui/tooltip'
import InfoTip from './InfoTip.tsx'

beforeEach(() => {
  // Radix measures an open tip with a ResizeObserver, which jsdom does not have.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** Focuses the ⓘ, which opens its tip, and returns the tip's box. */
const openTip = async (wrap: (tip: ReactNode) => ReactNode) => {
  render(<TooltipProvider>{wrap(<InfoTip about="the figure">What it is.</InfoTip>)}</TooltipProvider>)
  await userEvent.setup().tab()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'More about the figure' }))
  return document.querySelector('[data-slot="tooltip-content"]')!
}

// The tip is drawn outside the card, so it needs its own colours: on the navy payslip a navy tip would not show.
describe('InfoTip: colours', () => {
  it('takes the light colours when it is on the navy payslip', async () => {
    const tip = await openTip((child) => <ReceiptCard>{child}</ReceiptCard>)
    expect(tip.classList.contains('dark')).toBe(true)
  })

  it('keeps the page colours anywhere else', async () => {
    const tip = await openTip((child) => <SoftCard>{child}</SoftCard>)
    expect(tip.classList.contains('dark')).toBe(false)
  })
})
