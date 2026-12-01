import { Badge } from '@/components/ui/badge'
import type { AnnualOutcome } from '@/lib/computeScenario.ts'

/** Which return the estimate resembles, once there is an estimate. */
export default function FormBadge({ outcome }: { outcome: AnnualOutcome }) {
  return outcome.ok ? <Badge variant="secondary">Form {outcome.result.form}</Badge> : null
}
