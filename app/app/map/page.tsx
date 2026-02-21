"use client"

import { useState, useMemo, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TierBadge } from "@/components/tier-badge"
import { KPICard } from "@/components/kpi-card"
import { useClusters, useBuildings } from "@/hooks/use-data"
import { formatEur, formatKwh, formatPercent, viabilityScore } from "@/lib/calculations"
import { Loader2 } from "lucide-react"
import {
  Layers, Filter, X, ChevronRight, Download, Building2,
  TrendingUp, Users, FlaskConical, Info
} from "lucide-react"
import type { Building, Cluster, Tier } from "@/lib/types"

const LAYER_OPTIONS = [
  { value: "tier", label: "Tier Classification" },
  { value: "annual_heating_kwh", label: "Annual Heating kWh" },
  { value: "mean_intensity", label: "Mean Intensity kWh/m\u00B2" },
  { value: "epc_fg_share", label: "EPC F/G Share" },
  { value: "pre_1919", label: "Pre-1919 Share" },
  { value: "corporate_owner", label: "Corporate Owner Share" },
  { value: "infra_cost", label: "Infra Cost" },
  { value: "break_even", label: "Break-even Adoption" },
  { value: "modeled_profit", label: "Modeled Profit" },
]

const TIER_COLORS: Record<Tier, string> = {
  "Tier-1": "#22c55e",
  "Tier-2": "#eab308",
  "Tier-3": "#f97316",
  "Not viable": "#ef4444",
}

function getClusterColor(cluster: Cluster, layer: string): string {
  switch (layer) {
    case "tier": return TIER_COLORS[cluster.tier]
    case "annual_heating_kwh": {
      const norm = Math.min(cluster.annual_heating_kwh / 8000000, 1)
      return norm > 0.66 ? "#ef4444" : norm > 0.33 ? "#eab308" : "#22c55e"
    }
    case "mean_intensity": {
      const norm = Math.min(cluster.mean_intensity_kwh_m2 / 300, 1)
      return norm > 0.66 ? "#ef4444" : norm > 0.33 ? "#eab308" : "#22c55e"
    }
    case "epc_fg_share": {
      const share = cluster.epc_f_share + cluster.epc_g_share
      return share > 0.6 ? "#ef4444" : share > 0.3 ? "#eab308" : "#22c55e"
    }
    case "break_even": {
      return cluster.break_even_adoption > 0.5 ? "#ef4444" : cluster.break_even_adoption > 0.35 ? "#eab308" : "#22c55e"
    }
    case "modeled_profit": {
      return cluster.modeled_profit_horizon_eur > 500000 ? "#22c55e" : cluster.modeled_profit_horizon_eur > 0 ? "#eab308" : "#ef4444"
    }
    default: return "#6b7280"
  }
}

const SORT_OPTIONS = [
  { value: "score", label: "Viability Score" },
  { value: "profit", label: "Profit" },
  { value: "break_even_asc", label: "Break-even (asc)" },
  { value: "annual_kwh", label: "Annual kWh" },
  { value: "epc_fg", label: "EPC F/G Share" },
  { value: "corporate", label: "Corporate Share" },
]

const DEFAULT_WEIGHTS = { w_profit: 0.4, w_adoption: 0.35, w_density: 0.25 }

export default function MapPage() {
  const { data: clusters = [], isLoading: clustersLoading } = useClusters()
  const { data: buildings = [] } = useBuildings({ limit: 500 })
  const [selectedLayer, setSelectedLayer] = useState("tier")
  const [selectedCluster, setSelectedCluster] = useState<Cluster | null>(null)
  const [sortBy, setSortBy] = useState("score")
  const [tierFilter, setTierFilter] = useState<Tier[]>(["Tier-1", "Tier-2", "Tier-3", "Not viable"])
  const [breakEvenRange, setBreakEvenRange] = useState([0, 100])
  const [showFilters, setShowFilters] = useState(true)

  const filteredClusters = useMemo(() => {
    return clusters.filter(c => {
      if (!tierFilter.includes(c.tier)) return false
      const bePercent = c.break_even_adoption * 100
      if (bePercent < breakEvenRange[0] || bePercent > breakEvenRange[1]) return false
      return true
    })
  }, [clusters, tierFilter, breakEvenRange])

  const sortedClusters = useMemo(() => {
    const scored = filteredClusters.map(c => ({
      ...c,
      _score: viabilityScore(c, filteredClusters, DEFAULT_WEIGHTS)
    }))
    switch (sortBy) {
      case "score": return scored.sort((a, b) => b._score - a._score)
      case "profit": return scored.sort((a, b) => b.modeled_profit_horizon_eur - a.modeled_profit_horizon_eur)
      case "break_even_asc": return scored.sort((a, b) => a.break_even_adoption - b.break_even_adoption)
      case "annual_kwh": return scored.sort((a, b) => b.annual_heating_kwh - a.annual_heating_kwh)
      case "epc_fg": return scored.sort((a, b) => (b.epc_f_share + b.epc_g_share) - (a.epc_f_share + a.epc_g_share))
      case "corporate": return scored.sort((a, b) => b.corporate_owner_share - a.corporate_owner_share)
      default: return scored
    }
  }, [filteredClusters, sortBy])

  const clusterBuildings = useMemo(() => {
    if (!selectedCluster) return []
    return buildings.filter(b => b.cluster_id === selectedCluster.cluster_id)
  }, [selectedCluster, buildings])

  const toggleTier = useCallback((tier: Tier) => {
    setTierFilter(prev => prev.includes(tier) ? prev.filter(t => t !== tier) : [...prev, tier])
  }, [])

  if (clustersLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading heatmap data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-7rem)]">
      {/* Map Area */}
      <div className="flex-1 relative">
        {/* Map Visualization */}
        <div className="absolute inset-0 bg-secondary/20">
          {/* Grid Overlay */}
          <div className="absolute inset-0 overflow-hidden">
            <svg viewBox="0 0 1000 800" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
              {/* Berlin outline (simplified) */}
              <ellipse cx="500" cy="400" rx="400" ry="320" fill="none" stroke="currentColor" strokeWidth="1" className="text-border/40" />
              <text x="500" y="60" textAnchor="middle" className="text-xs fill-muted-foreground" fontSize="14">Berlin - 500m Grid Overlay</text>

              {/* Grid cells */}
              {sortedClusters.slice(0, 200).map((cluster, i) => {
                const col = i % 15
                const row = Math.floor(i / 15)
                const x = 100 + col * 55
                const y = 80 + row * 55
                const color = getClusterColor(cluster, selectedLayer)
                const isSelected = selectedCluster?.cluster_id === cluster.cluster_id
                return (
                  <g key={cluster.cluster_id}>
                    <rect
                      x={x} y={y} width={50} height={50}
                      fill={color}
                      fillOpacity={isSelected ? 0.9 : 0.4}
                      stroke={isSelected ? "#fff" : color}
                      strokeWidth={isSelected ? 2 : 0.5}
                      rx={2}
                      className="cursor-pointer hover:fill-opacity-70 transition-all"
                      onClick={() => setSelectedCluster(cluster)}
                    />
                    <title>{`${cluster.cluster_id} | ${cluster.district} | ${cluster.tier} | BE: ${formatPercent(cluster.break_even_adoption)}`}</title>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Layer Selector */}
          <div className="absolute top-4 left-4 z-10">
            <div className="bg-card/95 backdrop-blur border border-border rounded-lg p-2">
              <div className="flex items-center gap-2 mb-2 px-1">
                <Layers className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-medium text-card-foreground">Layer</span>
              </div>
              <Select value={selectedLayer} onValueChange={setSelectedLayer}>
                <SelectTrigger className="w-[200px] h-8 text-xs bg-secondary/30 border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LAYER_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Legend */}
          <div className="absolute bottom-4 left-4 z-10 bg-card/95 backdrop-blur border border-border rounded-lg p-3">
            <div className="text-xs text-muted-foreground mb-2">Legend</div>
            <div className="flex items-center gap-3">
              {Object.entries(TIER_COLORS).map(([tier, color]) => (
                <div key={tier} className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
                  <span className="text-xs text-card-foreground">{tier}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Cluster count */}
          <div className="absolute top-4 right-4 z-10">
            <Badge variant="secondary" className="font-mono text-xs">
              {filteredClusters.length} / {clusters.length} clusters
            </Badge>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-[400px] border-l border-border flex flex-col bg-background">
        {/* Filters Toggle */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Filters & Ranking</span>
          </div>
          <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => setShowFilters(!showFilters)}>
            {showFilters ? <X className="w-3.5 h-3.5" /> : <Filter className="w-3.5 h-3.5" />}
          </Button>
        </div>

        {showFilters && (
          <div className="px-4 py-3 border-b border-border space-y-4">
            {/* Tier Filter */}
            <div>
              <div className="text-xs text-muted-foreground mb-2">Tier</div>
              <div className="flex flex-wrap gap-1.5">
                {(["Tier-1", "Tier-2", "Tier-3", "Not viable"] as Tier[]).map(tier => (
                  <button
                    key={tier}
                    onClick={() => toggleTier(tier)}
                    className={`px-2.5 py-1 rounded text-xs font-mono border transition-colors ${
                      tierFilter.includes(tier)
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>

            {/* Break-even Range */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">Break-even Adoption</span>
                <span className="text-xs font-mono text-foreground">{breakEvenRange[0]}% - {breakEvenRange[1]}%</span>
              </div>
              <Slider
                value={breakEvenRange}
                onValueChange={setBreakEvenRange}
                max={100}
                step={5}
                className="w-full"
              />
            </div>

            {/* Sort By */}
            <div>
              <div className="text-xs text-muted-foreground mb-2">Rank by</div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-8 text-xs bg-secondary/30 border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {/* Cluster List or Detail */}
        <ScrollArea className="flex-1">
          {selectedCluster ? (
            <ClusterDetailDrawer
              cluster={selectedCluster}
              buildings={clusterBuildings}
              allClusters={clusters}
              onClose={() => setSelectedCluster(null)}
            />
          ) : (
            <div className="px-4 py-3 space-y-1">
              {sortedClusters.slice(0, 50).map((c, i) => (
                <button
                  key={c.cluster_id}
                  onClick={() => setSelectedCluster(c)}
                  className="w-full flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-secondary/50 transition-colors text-left"
                >
                  <span className="text-xs font-mono text-muted-foreground w-5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-foreground">{c.cluster_id}</span>
                      <TierBadge tier={c.tier} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {c.district} | {c.unit_count} units | BE: {formatPercent(c.break_even_adoption)}
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/30" />
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  )
}

function ClusterDetailDrawer({
  cluster,
  buildings,
  allClusters,
  onClose
}: {
  cluster: Cluster
  buildings: Building[]
  allClusters: Cluster[]
  onClose: () => void
}) {
  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold font-mono text-foreground">{cluster.cluster_id}</span>
            <TierBadge tier={cluster.tier} />
          </div>
          <span className="text-sm text-muted-foreground">{cluster.district}</span>
        </div>
        <Button variant="ghost" size="icon" className="w-7 h-7" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3">
        <KPICard label="Annual kWh" value={formatKwh(cluster.annual_heating_kwh)} formula="sum(building_kwh)" />
        <KPICard label="Units" value={cluster.unit_count.toString()} />
        <KPICard label="Break-even" value={formatPercent(cluster.break_even_adoption)} formula="infra_cost / lifetime_revenue" />
        <KPICard label="Profit" value={`\u20AC${formatEur(cluster.modeled_profit_horizon_eur)}`} formula="adoption * revenue - cost" />
        <KPICard label="Infra Cost" value={`\u20AC${formatEur(cluster.infra_cost_est_eur)}`} formula="base + per_building * count" />
        <KPICard label="Buildings" value={cluster.building_count.toString()} />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-secondary/30">
          <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
          <TabsTrigger value="buildings" className="text-xs">Buildings</TabsTrigger>
          <TabsTrigger value="actions" className="text-xs">Actions</TabsTrigger>
          <TabsTrigger value="scenario" className="text-xs">Scenario</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-3 mt-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between py-1.5 border-b border-border/50">
              <span className="text-xs text-muted-foreground">EPC F share</span>
              <span className="text-xs font-mono text-foreground">{formatPercent(cluster.epc_f_share)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/50">
              <span className="text-xs text-muted-foreground">EPC G share</span>
              <span className="text-xs font-mono text-foreground">{formatPercent(cluster.epc_g_share)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/50">
              <span className="text-xs text-muted-foreground">Pre-1919 share</span>
              <span className="text-xs font-mono text-foreground">{formatPercent(cluster.pre_1919_share)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/50">
              <span className="text-xs text-muted-foreground">Corporate owner share</span>
              <span className="text-xs font-mono text-foreground">{formatPercent(cluster.corporate_owner_share)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/50">
              <span className="text-xs text-muted-foreground">Mean intensity</span>
              <span className="text-xs font-mono text-foreground">{cluster.mean_intensity_kwh_m2} kWh/m\u00B2</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/50">
              <span className="text-xs text-muted-foreground">Insulation deficiency</span>
              <span className="text-xs font-mono text-foreground">{formatPercent(cluster.insulation_deficiency_share)}</span>
            </div>
          </div>
          <div className="rounded-md bg-secondary/20 p-3">
            <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
              <Info className="w-3 h-3" /> Recommendation
            </div>
            <p className="text-xs text-foreground leading-relaxed">
              {cluster.tier === "Tier-1"
                ? "High-viability cluster suitable for immediate deployment planning. Corporate ownership concentration may accelerate adoption."
                : cluster.tier === "Tier-2"
                  ? "Moderate viability. Consider coalition-building to improve adoption certainty before committing infrastructure investment."
                  : "Viability requires further scenario analysis or improved adoption assumptions."}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="buildings" className="mt-3">
          {buildings.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              No buildings loaded for this cluster.
            </div>
          ) : (
            <div className="space-y-2">
              {buildings.map(b => (
                <div key={b.building_id} className="rounded-md border border-border/50 p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-foreground">{b.address_label}</span>
                    <Badge variant="outline" className="text-xs">{b.epc_rating || "N/A"}</Badge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{b.year_built}</span>
                    <span>{b.unit_count} units</span>
                    <span>{b.heating_type}</span>
                    <span>{formatKwh(b.annual_heating_kwh)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="actions" className="mt-3 space-y-2">
          <Button className="w-full justify-start gap-2 bg-primary text-primary-foreground" size="sm">
            <TrendingUp className="w-4 h-4" /> Create Deployment Plan
          </Button>
          <Button variant="outline" className="w-full justify-start gap-2 border-border text-foreground" size="sm">
            <Users className="w-4 h-4" /> Start Coalition
          </Button>
          <Button variant="outline" className="w-full justify-start gap-2 border-border text-foreground" size="sm">
            <Download className="w-4 h-4" /> Export Cluster Data
          </Button>
        </TabsContent>

        <TabsContent value="scenario" className="mt-3">
          <div className="rounded-md bg-secondary/20 p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <FlaskConical className="w-3.5 h-3.5" /> Baseline 2024 vs Current
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs text-muted-foreground">Metric</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Baseline</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Current</div>
              </div>
            </div>
            {[
              { m: "Break-even", base: formatPercent(cluster.break_even_adoption), current: formatPercent(cluster.break_even_adoption) },
              { m: "Profit", base: `\u20AC${formatEur(cluster.modeled_profit_horizon_eur)}`, current: `\u20AC${formatEur(cluster.modeled_profit_horizon_eur)}` },
              { m: "Tier", base: cluster.tier, current: cluster.tier },
            ].map(r => (
              <div key={r.m} className="grid grid-cols-3 gap-2 text-center py-1 border-t border-border/30">
                <div className="text-xs text-foreground text-left">{r.m}</div>
                <div className="text-xs font-mono text-muted-foreground">{r.base}</div>
                <div className="text-xs font-mono text-foreground">{r.current}</div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
