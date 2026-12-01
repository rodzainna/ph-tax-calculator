import { createContext } from 'react'

/** True inside the navy payslip, for what is drawn outside it and so cannot pick up its colours, such as a tip. */
export const OnNavyContext = createContext(false)
