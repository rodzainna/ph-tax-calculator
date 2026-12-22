import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import type { MonthlyForm } from './monthlyOutcome.ts'

export interface MonthlyFormContextValue {
  form: MonthlyForm
  /** Updates the Monthly form. Everything stays in memory; nothing is stored or sent. */
  setForm: Dispatch<SetStateAction<MonthlyForm>>
}

export const MonthlyFormContext = createContext<MonthlyFormContextValue | null>(null)

export function useMonthlyForm(): MonthlyFormContextValue {
  const context = useContext(MonthlyFormContext)
  if (!context) throw new Error('useMonthlyForm must be used inside MonthlyFormProvider')
  return context
}
