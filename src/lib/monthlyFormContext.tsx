import { useMemo, useState, type ReactNode } from 'react'
import { MonthlyFormContext } from './useMonthlyForm.ts'
import { initialMonthlyForm, type MonthlyForm } from './monthlyOutcome.ts'
import { capTaxYear } from './taxYears.ts'

/** Holds the Monthly form above the pages, so it survives a trip to another page. It lives in memory only. */
export function MonthlyFormProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<MonthlyForm>(() => initialMonthlyForm(capTaxYear(new Date().getFullYear())))
  const value = useMemo(() => ({ form, setForm }), [form])
  return <MonthlyFormContext.Provider value={value}>{children}</MonthlyFormContext.Provider>
}
