import { ChevronUp, X } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import PesoAmount from '@/components/shared/PesoAmount.tsx'
import { ReceiptCard, RESULT_NAVY } from '@/components/shared/AppCard.tsx'
import FormBadge from '@/components/summary/FormBadge.tsx'
import SummaryBody from '@/components/summary/SummaryBody.tsx'
import { SUMMARY_TITLE, summaryTitle } from '@/components/summary/summaryHeading.ts'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import type { AnnualOutcome } from '@/lib/computeScenario.ts'
import { headlineFor, type Headline } from '@/lib/headline.ts'
import { cn } from '@/lib/utils'

interface Props {
  outcome: AnnualOutcome
  /** What the figure assumes about the rest of the year, such as "Until Dec 31". */
  assumption: string
  /** The column that shows the same estimate on wide screens. It has to be focusable. */
  sideColumn: RefObject<HTMLElement | null>
}

/** Where the side column takes over: Tailwind's xl, the width that hides the bar. */
const SIDE_COLUMN_SHOWN = '(min-width: 80rem)'

const sideColumnShown = () => window.matchMedia?.(SIDE_COLUMN_SHOWN)

/** The line above the figure. With no estimate, it says whether something entered needs fixing. */
function barLabel(outcome: AnnualOutcome, headline: Headline | null): string {
  if (headline) return headline.tone === 'neutral' ? `Estimated ${headline.label.toLowerCase()}` : headline.label
  return !outcome.ok && !outcome.empty ? 'Check your entries' : 'Estimate'
}

/**
 * On narrow screens the estimate stays at the bottom of the screen, with the full working behind "Details".
 * index.css looks for `data-summary-bar`, to keep a focused field and the end of the page clear of it.
 */
export default function MobileSummaryBar({ outcome, assumption, sideColumn }: Props) {
  const headline = outcome.ok ? headlineFor(outcome.result) : null
  const [open, setOpen] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  // The sheet is drawn outside the bar, so hiding the bar on a wider screen leaves it open: it is closed here.
  useEffect(() => {
    const shown = open ? sideColumnShown() : undefined
    if (!shown) return
    const closeOnceShown = () => {
      if (shown.matches) setOpen(false)
    }
    shown.addEventListener('change', closeOnceShown)
    return () => shown.removeEventListener('change', closeOnceShown)
  }, [open])

  /**
   * Opening the sheet focuses the part that scrolls, so the arrow keys move it at once. It is not a control, so nothing
   * starts out highlighted.
   */
  const focusScroller = (event: Event) => {
    event.preventDefault()
    scroller.current?.focus({ preventScroll: true })
  }

  /** Closing returns the focus to Details, except once that is hidden: then the side column takes it. */
  const returnFocus = (event: Event) => {
    if (!sideColumnShown()?.matches) return
    event.preventDefault()
    sideColumn.current?.focus({ preventScroll: true })
  }

  return (
    // Edge to edge on phones, and a floating card on wider screens, as wide as the page's content: its largest
    // width less its side padding.
    <div
      data-summary-bar
      className={cn(
        RESULT_NAVY,
        'fixed inset-x-0 bottom-0 z-40 border-t bg-card px-4 py-3 text-card-foreground sm:inset-x-4 sm:bottom-3 sm:mx-auto sm:max-w-[calc(var(--container-6xl)-2rem)] sm:rounded-2xl sm:border sm:shadow-card-hover xl:hidden',
      )}
    >
      <Sheet open={open} onOpenChange={setOpen}>
        {/* The button moves to its own line rather than sit under a very long figure. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {/* Atomic, so the figure is announced together with the line that says what it is. */}
          <div aria-live="polite" aria-atomic="true">
            <p className="text-xs text-muted-foreground">{barLabel(outcome, headline)}</p>
            <p className="text-xl font-semibold">
              {headline ? <PesoAmount value={headline.amount} size="total" plain /> : '—'}
            </p>
          </div>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="ml-auto">
              Details <ChevronUp />
            </Button>
          </SheetTrigger>
        </div>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[85dvh] gap-0 overflow-hidden rounded-t-2xl bg-background data-[side=bottom]:border-t-0"
          onOpenAutoFocus={focusScroller}
          onCloseAutoFocus={returnFocus}
        >
          {/* The top of the payslip stays put, so the title and the close button stay in view. */}
          <div className={cn(RESULT_NAVY, 'bg-card text-card-foreground')}>
            <div aria-hidden className="h-1 bg-gradient-to-r from-brand-coral via-brand-blush to-brand-teal-bright" />
            <div className="flex items-center gap-3 py-3 pr-3 pl-5">
              <div className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <SheetTitle className={cn(SUMMARY_TITLE, 'font-sans')}>{summaryTitle(outcome)}</SheetTitle>
                <FormBadge outcome={outcome} />
              </div>
              <SheetClose asChild>
                {/* It looks 28px, and an invisible area around it makes the 44px a finger needs. */}
                <Button variant="ghost" size="icon-sm" className="relative after:absolute after:-inset-2">
                  <X className="icon-on-dark" />
                  <span className="sr-only">Close</span>
                </Button>
              </SheetClose>
            </div>
          </div>
          <div ref={scroller} tabIndex={-1} className="min-h-0 overflow-y-auto outline-none">
            <ReceiptCard topBar={false} className="rounded-t-none pt-1">
              <SummaryBody outcome={outcome} assumption={assumption} heading={false} />
            </ReceiptCard>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
