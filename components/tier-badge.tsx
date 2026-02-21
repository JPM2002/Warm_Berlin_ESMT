import { Badge } from "@/components/ui/badge"
import type { Tier, ReadinessStatus } from "@/lib/types"

const TIER_STYLES: Record<Tier, string> = {
  "Tier-1": "bg-tier-1/15 text-tier-1 border-tier-1/30",
  "Tier-2": "bg-tier-2/15 text-tier-2 border-tier-2/30",
  "Tier-3": "bg-tier-3/15 text-tier-3 border-tier-3/30",
  "Not viable": "bg-tier-not-viable/15 text-tier-not-viable border-tier-not-viable/30",
}

export function TierBadge({ tier }: { tier: Tier }) {
  return (
    <Badge variant="outline" className={`text-xs font-mono ${TIER_STYLES[tier]}`}>
      {tier}
    </Badge>
  )
}

const STATUS_STYLES: Record<ReadinessStatus, string> = {
  "Cold": "bg-status-cold/15 text-status-cold border-status-cold/30",
  "Warm": "bg-status-warm/15 text-status-warm border-status-warm/30",
  "Ready": "bg-status-ready/15 text-status-ready border-status-ready/30",
  "Urgent": "bg-status-urgent/15 text-status-urgent border-status-urgent/30",
}

export function ReadinessBadge({ status }: { status: ReadinessStatus }) {
  return (
    <Badge variant="outline" className={`text-xs ${STATUS_STYLES[status]}`}>
      {status}
    </Badge>
  )
}
