import type { AnnualOutcome } from '@/lib/computeScenario.ts'

/** The heading of the estimate, shared by the receipt and the top of the bar's details. */
export const SUMMARY_TITLE = 'text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground'

export const summaryTitle = (outcome: AnnualOutcome) => `Tax estimate${outcome.ok ? ` · ${outcome.result.year}` : ''}`
