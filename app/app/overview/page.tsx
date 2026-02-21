"use client"

import { useMemo } from "react"
import Link from "next/link"
import { Zap, Building2, TrendingUp, AlertTriangle, ArrowRight, Star, FlaskConical, Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { KPICard } from "@/components/kpi-card"
import { TierBadge } from "@/components/tier-badge"
import { useClusters, useOverviewStats } from "@/hooks/use-data"
import { formatEur, formatKwh, formatPercent, viabilityScore } from "@/lib/calculations"

const DEFAULT_WEIGHTS = { w_profit: 0.4, w_adoption: 0.35, w_density: 0.25 }

export default function OverviewPage() {
  const { data: clusters, isLoading: clustersLoading } = useClusters()
  const { data: stats, isLoading: statsLoading } = useOverviewStats()

  const tierStats = useMemo(() => {
    if (!clusters) return { tier1: 0, tier2: 0, tier3: 0, notViable: 0, total: 0 }
    return {
      tier1: clusters.filter(c => c.tier === "Tier-1").length,
      tier2: clusters.filter(c => c.tier === "Tier-2").length,
      tier3: clusters.filter(c => c.tier === "Tier-3").length,
      notViable: clusters.filter(c => c.tier === "Not viable").length,
      total: clusters.length,
    }
  }, [clusters])

  const topOpportunities = useMemo(() => {
    if (!clusters) return []
    return [...clusters]
      .map(c => ({ ...c, score: viabilityScore(c, clusters, DEFAULT_WEIGHTS) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
  }, [clusters])

  if (clustersLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading heat intelligence data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Heat Intelligence Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Berlin 2024 residential heating market analysis
            {stats && <span className="ml-2 font-mono text-primary">({stats.totalBuildings.toLocaleString()} buildings)</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/app/map">
            <Button variant="outline" size="sm" className="gap-2 text-foreground border-border">
              Open Heatmap <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
          <Link href="/app/scenario-lab">
            <Button size="sm" className="gap-2 bg-primary text-primary-foreground">
              <FlaskConical className="w-3.5 h-3.5" /> Scenario Lab
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards from real DB stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Total Buildings"
          value={stats ? stats.totalBuildings.toLocaleString() : "..."}
          sublabel={`${stats?.districtCount ?? 0} districts`}
          icon={Building2}
        />
        <KPICard
          label="Total Units"
          value={stats ? stats.totalUnits.toLocaleString() : "..."}
          sublabel={`${stats ? (stats.totalArea / 1_000_000).toFixed(1) : "0"}M m\u00B2 total area`}
          icon={TrendingUp}
        />
        <KPICard
          label="Avg Energy Intensity"
          value={stats ? `${stats.avgEnergyIntensity.toFixed(1)} kWh/m\u00B2` : "..."}
          sublabel="Across all buildings"
          icon={Zap}
        />
        <KPICard
          label="EPC F/G Buildings"
          value={stats ? (
            ((stats.epcDistribution["F"] ?? 0) + (stats.epcDistribution["G"] ?? 0)).toLocaleString()
          ) : "..."}
          sublabel={stats ? `${(((stats.epcDistribution["F"] ?? 0) + (stats.epcDistribution["G"] ?? 0)) / stats.totalBuildings * 100).toFixed(1)}% of total` : ""}
          icon={AlertTriangle}
        />
      </div>

      {/* Tier Distribution */}
      <div className="grid lg:grid-cols-4 gap-4">
        {(["Tier-1", "Tier-2", "Tier-3", "Not viable"] as const).map(tier => {
          const count = tier === "Tier-1" ? tierStats.tier1 : tier === "Tier-2" ? tierStats.tier2 : tier === "Tier-3" ? tierStats.tier3 : tierStats.notViable
          const pct = tierStats.total > 0 ? ((count / tierStats.total) * 100).toFixed(1) : "0"
          return (
            <Card key={tier} className="bg-card border-border/60">
              <CardContent className="pt-4 pb-3 px-4 flex items-center justify-between">
                <div>
                  <TierBadge tier={tier} />
                  <div className="mt-2 text-xl font-bold font-mono text-card-foreground">{count}</div>
                  <div className="text-xs text-muted-foreground">{pct}% of clusters</div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Opportunities */}
        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-card-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Top 10 Opportunities
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {topOpportunities.map((c, i) => (
                <Link key={c.cluster_id} href={`/app/map?cluster=${c.cluster_id}`}>
                  <div className="flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-secondary/50 transition-colors group">
                    <span className="text-xs font-mono text-muted-foreground w-5">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-card-foreground font-mono">{c.cluster_id}</span>
                        <TierBadge tier={c.tier} />
                        <span className="text-xs text-muted-foreground">{c.district}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-0.5 text-xs text-muted-foreground">
                        <span>{formatKwh(c.annual_heating_kwh)}</span>
                        <span>{c.unit_count} units</span>
                        <span>BE: {formatPercent(c.break_even_adoption)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-mono text-card-foreground">{`\u20AC${formatEur(c.modeled_profit_horizon_eur)}`}</div>
                      <div className="text-xs text-muted-foreground">Profit</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* District Breakdown + Quick Actions */}
        <div className="space-y-6">
          <Card className="bg-card border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-card-foreground flex items-center gap-2">
                <Star className="w-4 h-4 text-primary" />
                District Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="space-y-2">
                {stats?.buildingsByDistrict.slice(0, 6).map(d => (
                  <div key={d.district} className="flex items-center gap-3 rounded-md px-3 py-2 bg-secondary/20">
                    <Building2 className="w-3.5 h-3.5 text-primary" />
                    <span className="text-sm text-card-foreground flex-1">{d.district}</span>
                    <span className="text-xs font-mono text-muted-foreground">{d.count.toLocaleString()} buildings</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-card-foreground flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-primary" />
                Recent Scenario Runs
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="space-y-2">
                {[
                  { name: "Baseline 2024", date: "Dec 15, 2024", tier1: tierStats.tier1 },
                  { name: "Aggressive Margins", date: "Dec 14, 2024", tier1: tierStats.tier1 + 12 },
                  { name: "Low Infra Cost", date: "Dec 12, 2024", tier1: tierStats.tier1 + 25 },
                ].map(s => (
                  <div key={s.name} className="flex items-center gap-3 rounded-md px-3 py-2.5 bg-secondary/20">
                    <div className="flex-1">
                      <div className="text-sm text-card-foreground">{s.name}</div>
                      <div className="text-xs text-muted-foreground">{s.date}</div>
                    </div>
                    <Badge variant="secondary" className="text-xs font-mono">{s.tier1} Tier-1</Badge>
                  </div>
                ))}
              </div>
              <Link href="/app/scenario-lab">
                <Button variant="ghost" size="sm" className="w-full mt-3 text-xs text-primary gap-1">
                  Open Scenario Lab <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
