"use client"

import { useMemo } from "react"
import Link from "next/link"
import { Zap, Building2, TrendingUp, AlertTriangle, ArrowRight, Star, FlaskConical } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { KPICard } from "@/components/kpi-card"
import { TierBadge } from "@/components/tier-badge"
import { mockData } from "@/lib/mock-data"
import { formatEur, formatKwh, formatPercent, viabilityScore } from "@/lib/calculations"

const DEFAULT_WEIGHTS = { w_profit: 0.4, w_adoption: 0.35, w_density: 0.25 }

export default function OverviewPage() {
  const { clusters } = mockData

  const stats = useMemo(() => {
    const totalKwh = clusters.reduce((sum, c) => sum + c.annual_heating_kwh, 0)
    const totalSpend = clusters.reduce((sum, c) => sum + c.heating_spend_est_eur, 0)
    const avgIntensity = clusters.reduce((sum, c) => sum + c.mean_intensity_kwh_m2, 0) / clusters.length
    const avgEpcFG = clusters.reduce((sum, c) => sum + c.epc_f_share + c.epc_g_share, 0) / clusters.length
    const tier1 = clusters.filter(c => c.tier === "Tier-1").length
    const tier2 = clusters.filter(c => c.tier === "Tier-2").length
    const tier3 = clusters.filter(c => c.tier === "Tier-3").length
    const notViable = clusters.filter(c => c.tier === "Not viable").length
    return { totalKwh, totalSpend, avgIntensity, avgEpcFG, tier1, tier2, tier3, notViable }
  }, [clusters])

  const topOpportunities = useMemo(() => {
    return [...clusters]
      .map(c => ({ ...c, score: viabilityScore(c, clusters, DEFAULT_WEIGHTS) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
  }, [clusters])

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Heat Intelligence Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">Berlin 2024 residential heating market analysis</p>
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Annual Consumption"
          value={formatKwh(stats.totalKwh)}
          sublabel="Total residential heating"
          icon={Zap}
        />
        <KPICard
          label="Annual Spend"
          value={`\u20AC${formatEur(stats.totalSpend)}`}
          sublabel="Estimated market value"
          icon={TrendingUp}
        />
        <KPICard
          label="Mean Intensity"
          value={`${stats.avgIntensity.toFixed(1)} kWh/m\u00B2`}
          sublabel="Avg. across clusters"
          icon={Building2}
        />
        <KPICard
          label="EPC F/G Share"
          value={formatPercent(stats.avgEpcFG)}
          sublabel="Structural inefficiency"
          icon={AlertTriangle}
        />
      </div>

      {/* Tier Distribution */}
      <div className="grid lg:grid-cols-4 gap-4">
        {(["Tier-1", "Tier-2", "Tier-3", "Not viable"] as const).map(tier => {
          const count = tier === "Tier-1" ? stats.tier1 : tier === "Tier-2" ? stats.tier2 : tier === "Tier-3" ? stats.tier3 : stats.notViable
          const pct = ((count / clusters.length) * 100).toFixed(1)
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

        {/* Quick Actions + Watchlist */}
        <div className="space-y-6">
          <Card className="bg-card border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-card-foreground flex items-center gap-2">
                <Star className="w-4 h-4 text-primary" />
                Watchlist
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="space-y-2">
                {topOpportunities.slice(0, 5).map(c => (
                  <div key={c.cluster_id} className="flex items-center gap-3 rounded-md px-3 py-2 bg-secondary/20">
                    <Star className="w-3.5 h-3.5 text-chart-2 fill-chart-2" />
                    <span className="text-sm font-mono text-card-foreground">{c.cluster_id}</span>
                    <TierBadge tier={c.tier} />
                    <span className="text-xs text-muted-foreground ml-auto">{c.district}</span>
                  </div>
                ))}
              </div>
              <Button variant="ghost" size="sm" className="w-full mt-3 text-xs text-muted-foreground">
                View all watchlist items
              </Button>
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
                  { name: "Baseline 2024", date: "Dec 15, 2024", tier1: stats.tier1 },
                  { name: "Aggressive Margins", date: "Dec 14, 2024", tier1: stats.tier1 + 12 },
                  { name: "Low Infra Cost", date: "Dec 12, 2024", tier1: stats.tier1 + 25 },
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
