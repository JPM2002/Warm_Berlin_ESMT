import { Card, CardContent } from "@/components/ui/card"
import { Info } from "lucide-react"
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger
} from "@/components/ui/tooltip"

interface KPICardProps {
  label: string
  value: string
  sublabel?: string
  formula?: string
  icon?: React.ComponentType<{ className?: string }>
  trend?: "up" | "down" | "neutral"
}

export function KPICard({ label, value, sublabel, formula, icon: Icon }: KPICardProps) {
  return (
    <Card className="bg-card border-border/60">
      <CardContent className="pt-4 pb-3 px-4">
        <div className="flex items-start justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
          <div className="flex items-center gap-1">
            {Icon && <Icon className="w-4 h-4 text-muted-foreground/50" />}
            {formula && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-3.5 h-3.5 text-muted-foreground/40 hover:text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs font-mono">{formula}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
        <div className="mt-2 text-2xl font-bold font-mono text-card-foreground tracking-tight">{value}</div>
        {sublabel && <div className="mt-1 text-xs text-muted-foreground">{sublabel}</div>}
      </CardContent>
    </Card>
  )
}
