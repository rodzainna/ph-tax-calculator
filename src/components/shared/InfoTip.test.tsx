// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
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

const renderTip = () => {
  render(
    <TooltipProvider>
      <InfoTip about="the figure">What it is.</InfoTip>
    </TooltipProvider>,
  )
  return screen.getByRole('button', { name: 'More about the figure' })
}

const isShown = () => document.querySelector('[data-slot="tooltip-content"]') !== null

/**
 * A tap, in the order a phone browser sends it: the finger "leaves" as it lifts, before the click. Android Chrome also
 * focuses the button in between, which opens the tip; iPhone Safari does not.
 */
const tap = (button: HTMLElement, { focuses }: { focuses: boolean }) => {
  fireEvent.pointerDown(button, { pointerType: 'touch', buttons: 1 })
  fireEvent.pointerUp(button, { pointerType: 'touch', buttons: 0 })
  fireEvent.pointerLeave(button, { pointerType: 'touch', buttons: 0 })
  if (focuses) act(() => button.focus())
  fireEvent.click(button)
}

/** Enter on a focused button: a key press, then a click, with no pointer events. */
const pressEnter = (button: HTMLElement) => {
  fireEvent.keyDown(button, { key: 'Enter' })
  fireEvent.click(button)
}

describe('InfoTip: taps', () => {
  it.each([
    ['focuses the button, as Android Chrome does', true],
    ['leaves the focus alone, as iPhone Safari does', false],
  ])('opens on one tap and closes on the next, where a tap %s', (_how, focuses) => {
    const button = renderTip()
    tap(button, { focuses })
    expect(isShown()).toBe(true)
    tap(button, { focuses })
    expect(isShown()).toBe(false)
    tap(button, { focuses })
    expect(isShown()).toBe(true)
  })
})

// A press that never becomes a click must not decide what a later click does.
describe('InfoTip: a press that is given up', () => {
  // Some screen readers send a click with no pointer or key press before it.
  const bareClick = (button: HTMLElement) => fireEvent.click(button)

  it.each([
    [
      'is dragged off with the mouse',
      bareClick,
      (button: HTMLElement) => {
        fireEvent.pointerDown(button, { pointerType: 'mouse', buttons: 1 })
        fireEvent.pointerLeave(button, { pointerType: 'mouse', buttons: 1 })
      },
    ],
    [
      'turns into a scroll',
      bareClick,
      (button: HTMLElement) => {
        fireEvent.pointerDown(button, { pointerType: 'touch', buttons: 1 })
        fireEvent.pointerCancel(button, { pointerType: 'touch', buttons: 0 })
      },
    ],
    [
      // Nothing about the pointer says this one was given up, so the key press has to.
      'is lifted without a click',
      pressEnter,
      (button: HTMLElement) => {
        fireEvent.pointerDown(button, { pointerType: 'touch', buttons: 1 })
        fireEvent.pointerUp(button, { pointerType: 'touch', buttons: 0 })
        fireEvent.pointerLeave(button, { pointerType: 'touch', buttons: 0 })
      },
    ],
  ])('opens the tip on the next click, after a press on an open tip that %s', (_how, click, giveUp) => {
    const button = renderTip()
    act(() => button.focus())
    expect(isShown()).toBe(true)
    // The press closes the tip, and then comes to nothing.
    giveUp(button)
    expect(isShown()).toBe(false)
    click(button)
    expect(isShown()).toBe(true)
  })
})
