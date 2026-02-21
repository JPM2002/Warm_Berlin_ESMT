"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { TierBadge } from "@/components/tier-badge"
import { KPICard } from "@/components/kpi-card"
import { useClusters } from "@/hooks/use-data"
import { formatEur, formatKwh, formatPercent } from "@/lib/calculations"
import {
  Briefcase, Filter, Download, AlertTriangle, Plus, ChevronRight
} from "lucide-react"

export default function PortfoliosPage() {
  const { data: clusters = [] } = useClusters()
  const [corpMinShare, setCorpMinShare] = useState(30)
  const [unitMin, setUnitMin] = useState(50)
  const [maxBreakEven, setMaxBreakEven] = useState(50)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const portfolioClusters = useMemo(() => {
    return clusters.filter(c =>
      c.corporate_owner_share * 100 >= corpMinShare &&
      c.unit_count >= unitMin &&
      c.break_even_adoption * 100 <= maxBreakEven &&
      (c.tier === "Tier-1" || c.tier === "Tier-2")
    )
  }, [clusters, corpMinShare, unitMin, maxBreakEven])

  const planClusters = useMemo(() => {
    return portfolioClusters.filter(c => selectedIds.has(c.cluster_id))
  }, [portfolioClusters, selectedIds])

  const planStats = useMemo(() => {
    const totalKwh = planClusters.reduce((s, c) => s + c.annual_heating_kwh, 0)
    const totalUnits = planClusters.reduce((s, c) => s + c.unit_count, 0)
    const totalInfra = planClusters.reduce((s, c) => s + c.infra_cost_est_eur, 0)
    const totalProfit = planClusters.reduce((s, c) => s + c.modeled_profit_horizon_eur, 0)
    const avgBE = planClusters.length > 0
      ? planClusters.reduce((s, c) => s + c.break_even_adoption, 0) / planClusters.length
      : 0
    return { totalKwh, totalUnits, totalInfra, totalProfit, avgBE }
  }, [planClusters])

  const toggleCluster = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const riskFlags = useMemo(() => {
    const flags: { label: string; count: number; severity: "high" | "medium" | "low" }[] = []
    const lowDensity = planClusters.filter(c => c.unit_count < 30).length
    if (lowDensity > 0) flags.push({ label: "Low unit density", count: lowDensity, severity: "medium" })
    const lowCorp = planClusters.filter(c => c.corporate_owner_share < 0.3).length
    if (lowCorp > 0) flags.push({ label: "Low corporate share", count: lowCorp, severity: "medium" })
    const highInfra = planClusters.filter(c => c.infra_cost_est_eur > 1000000).length
    if (highInfra > 0) flags.push({ label: "High infra cost", count: highInfra, severity: "high" })
    const nearThreshold = planClusters.filter(c => c.break_even_adoption > 0.35 && c.break_even_adoption <= 0.5).length
    if (nearThreshold > 0) flags.push({ label: "Near break-even threshold", count: nearThreshold, severity: "low" })
    return flags
  }, [planClusters])

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-primary" /> Portfolio Aggregation
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Identify high corporate-concentration zones for deployment planning</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 border-border text-foreground">
          <Download className="w-3.5 h-3.5" /> Export Plan
        </Button>
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        {/* Filters */}
        <div className="space-y-4">
          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground flex items-center gap-2">
                <Filter className="w-4 h-4 text-primary" /> Portfolio Finder
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-muted-foreground">Min Corporate Share</span>
                  <span className="text-xs font-mono text-foreground">{corpMinShare}%</span>
                </div>
                <Slider value={[corpMinShare]} onValueChange={([v]) => setCorpMinShare(v)} max={100} step={5} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-muted-foreground">Min Unit Count</span>
                  <span className="text-xs font-mono text-foreground">{unitMin}</span>
                </div>
                <Slider value={[unitMin]} onValueChange={([v]) => setUnitMin(v)} max={300} step={10} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-muted-foreground">Max Break-even</span>
                  <span className="text-xs font-mono text-foreground">{maxBreakEven}%</span>
                </div>
                <Slider value={[maxBreakEven]} onValueChange={([v]) => setMaxBreakEven(v)} max={100} step={5} />
              </div>
              <div className="pt-2">
                <Badge variant="secondary" className="text-xs font-mono">{portfolioClusters.length} matches</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Risk View */}
          {planClusters.length > 0 && (
            <Card className="bg-card border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-card-foreground flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-chart-2" /> Risk Flags
                </CardTitle>
              </CardHeader>
              <CardContent>
                {riskFlags.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No risk flags detected.</p>
                ) : (
                  <div className="space-y-2">
                    {riskFlags.map(f => (
                      <div key={f.label} className="flex items-center justify-between py-1.5 border-b border-border/30">
                        <span className="text-xs text-foreground">{f.label}</span>
                        <Badge variant={f.severity === "high" ? "destructive" : "secondary"} className="text-[10px]">
                          {f.count} clusters
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Main Content */}
        <div className="space-y-4">
          {/* Deployment Plan Summary */}
          {planClusters.length > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-foreground">Deployment Plan ({planClusters.length} clusters selected)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-3">
                  <div className="text-center">
                    <div className="text-lg font-bold font-mono text-foreground">{formatKwh(planStats.totalKwh)}</div>
                    <div className="text-xs text-muted-foreground">Total kWh</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold font-mono text-foreground">{planStats.totalUnits.toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground">Units</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold font-mono text-foreground">{`\u20AC${formatEur(planStats.totalInfra)}`}</div>
                    <div className="text-xs text-muted-foreground">Infra Cost</div>
                  </div>
                  <div className="text-center">
                    <div className={`text-lg font-bold font-mono ${planStats.totalProfit >= 0 ? "text-tier-1" : "text-tier-not-viable"}`}>
                      {`\u20AC${formatEur(planStats.totalProfit)}`}
                    </div>
                    <div className="text-xs text-muted-foreground">Profit</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold font-mono text-foreground">{formatPercent(planStats.avgBE)}</div>
                    <div className="text-xs text-muted-foreground">Avg BE</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Cluster List */}
          <div className="space-y-1">
            {portfolioClusters.map(c => (
              <div
                key={c.cluster_id}
                className={`flex items-center gap-3 rounded-md px-4 py-3 border transition-colors cursor-pointer ${
                  selectedIds.has(c.cluster_id)
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/40 hover:bg-secondary/30"
                }`}
                onClick={() => toggleCluster(c.cluster_id)}
              >
                <Checkbox
                  checked={selectedIds.has(c.cluster_id)}
                  onCheckedChange={() => toggleCluster(c.cluster_id)}
                  className="border-border"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-foreground">{c.cluster_id}</span>
                    <TierBadge tier={c.tier} />
                    <span className="text-xs text-muted-foreground">{c.district}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                    <span>Corp: {formatPercent(c.corporate_owner_share)}</span>
                    <span>{c.unit_count} units</span>
                    <span>BE: {formatPercent(c.break_even_adoption)}</span>
                    <span className={c.modeled_profit_horizon_eur >= 0 ? "text-tier-1" : "text-tier-not-viable"}>
                      {`\u20AC${formatEur(c.modeled_profit_horizon_eur)}`}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
              </div>
            ))}
            {portfolioClusters.length === 0 && (
              <div className="text-center py-12">
                <p className="text-sm text-muted-foreground">No clusters match your filters. Relax corporate share or break-even thresholds.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
