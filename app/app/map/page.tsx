"use client"

import { useState, useMemo, useCallback } from "react"
import dynamic from "next/dynamic"
import { Card, CardContent } from "@/components/ui/card"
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
import {
  Loader2, Layers, Filter, X, ChevronRight, Download, Building2,
  TrendingUp, Users, FlaskConical, Info, HelpCircle, MapPin
} from "lucide-react"
import type { Building, Cluster, Tier } from "@/lib/types"

// Dynamically import the map with SSR disabled (Leaflet requires window)
const BerlinMap = dynamic(() => import("@/components/berlin-map"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center bg-secondary/20">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Loading map tiles...</p>
      </div>
    </div>
  ),
})

const TIER_COLORS: Record<Tier, string> = {
  "Tier-1": "#34d399",
  "Tier-2": "#fbbf24",
  "Tier-3": "#f97316",
  "Not viable": "#ef4444",
}

const LAYER_OPTIONS = [
  { value: "tier", label: "Tier Classification", desc: "Investment viability tier based on break-even adoption rate" },
  { value: "annual_heating_kwh", label: "Annual Heating kWh", desc: "Total annual heating energy demand per cluster" },
  { value: "mean_intensity", label: "Mean Intensity kWh/m\u00B2", desc: "Average energy consumption per square meter" },
  { value: "epc_fg_share", label: "EPC F/G Share", desc: "Proportion of buildings with worst energy ratings" },
  { value: "break_even", label: "Break-even Adoption", desc: "Minimum adoption rate needed to recoup infrastructure cost" },
  { value: "modeled_profit", label: "Modeled Profit", desc: "Projected profit over the investment horizon" },
  { value: "corporate_owner", label: "Corporate Owner Share", desc: "Share of corporately-owned buildings (faster decisions)" },
]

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
  const [showInfo, setShowInfo] = useState(false)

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

  const handleSelectCluster = useCallback((cluster: Cluster) => {
    setSelectedCluster(cluster)
  }, [])

  const activeLayerInfo = LAYER_OPTIONS.find(l => l.value === selectedLayer)

  const tierSummary = useMemo(() => {
    const t1 = filteredClusters.filter(c => c.tier === "Tier-1").length
    const t2 = filteredClusters.filter(c => c.tier === "Tier-2").length
    const t3 = filteredClusters.filter(c => c.tier === "Tier-3").length
    const nv = filteredClusters.filter(c => c.tier === "Not viable").length
    return { t1, t2, t3, nv }
  }, [filteredClusters])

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
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Map Area */}
      <div className="flex-1 relative">
        <BerlinMap
          clusters={filteredClusters}
          selectedLayer={selectedLayer}
          selectedCluster={selectedCluster}
          onSelectCluster={handleSelectCluster}
        />

        {/* Top-left: Layer Selector + Info */}
        <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-2">
          <div className="bg-card/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-lg">
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-semibold text-card-foreground">Active Layer</span>
            </div>
            <Select value={selectedLayer} onValueChange={setSelectedLayer}>
              <SelectTrigger className="w-[220px] h-8 text-xs bg-secondary/40 border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[2000]">
                {LAYER_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs">{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {activeLayerInfo && (
              <p className="text-[10px] text-muted-foreground mt-1.5 leading-relaxed max-w-[220px]">
                {activeLayerInfo.desc}
              </p>
            )}
          </div>

          {/* Info Button */}
          <button
            onClick={() => setShowInfo(!showInfo)}
            className="bg-card/95 backdrop-blur-sm border border-border rounded-lg p-2.5 shadow-lg flex items-center gap-2 hover:bg-secondary/40 transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs text-card-foreground font-medium">What are clusters?</span>
          </button>
        </div>

        {/* Cluster Info Panel */}
        {showInfo && (
          <div className="absolute top-4 left-[268px] z-[1000] bg-card/95 backdrop-blur-sm border border-border rounded-lg p-4 shadow-lg w-[320px]">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-card-foreground">Understanding Clusters</span>
              </div>
              <button onClick={() => setShowInfo(false)}>
                <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
              <p>
                Berlin is divided into a <strong className="text-card-foreground">500m x 500m grid</strong>. Each cell
                represents a <strong className="text-card-foreground">cluster</strong> of nearby residential buildings
                that could share district heating infrastructure.
              </p>
              <p>
                Clusters are classified into <strong className="text-card-foreground">investment tiers</strong> based on
                the break-even adoption rate needed to justify infrastructure investment:
              </p>
              <div className="space-y-1.5">
                {([
                  { tier: "Tier-1" as Tier, label: "High viability", desc: "Break-even below 35% adoption. Immediate investment candidates." },
                  { tier: "Tier-2" as Tier, label: "Moderate viability", desc: "Break-even 35-50%. Coalition-building can unlock these." },
                  { tier: "Tier-3" as Tier, label: "Low viability", desc: "Break-even 50-70%. Need scenario improvement." },
                  { tier: "Not viable" as Tier, label: "Not viable", desc: "Break-even above 70%. Not economically feasible." },
                ]).map(t => (
                  <div key={t.tier} className="flex items-start gap-2 p-1.5 rounded bg-secondary/20">
                    <div className="w-2.5 h-2.5 rounded-sm mt-0.5 shrink-0" style={{ backgroundColor: TIER_COLORS[t.tier] }} />
                    <div>
                      <span className="text-xs font-medium text-card-foreground">{t.tier}</span>
                      <span className="text-[10px] text-muted-foreground"> -- {t.label}</span>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{t.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p>
                Switch <strong className="text-card-foreground">layers</strong> to explore different dimensions:
                heating demand, energy intensity, EPC ratings, ownership patterns, and financial projections.
                Click any cluster to inspect its details.
              </p>
            </div>
          </div>
        )}

        {/* Bottom-left: Legend */}
        <div className="absolute bottom-6 left-4 z-[1000] bg-card/95 backdrop-blur-sm border border-border rounded-lg px-3 py-2 shadow-lg">
          <div className="flex items-center gap-4">
            {Object.entries(TIER_COLORS).map(([tier, color]) => (
              <div key={tier} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
                <span className="text-[10px] text-card-foreground font-medium">{tier}</span>
              </div>
            ))}
            <div className="h-3 w-px bg-border" />
            <span className="text-[10px] font-mono text-muted-foreground">
              {filteredClusters.length}/{clusters.length} visible
            </span>
          </div>
        </div>

        {/* Bottom-right: Tier Summary Pills */}
        <div className="absolute bottom-6 right-[416px] z-[1000] flex items-center gap-1.5">
          <div className="bg-card/95 backdrop-blur-sm border border-border rounded-lg px-3 py-1.5 shadow-lg flex items-center gap-3">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: TIER_COLORS["Tier-1"] }} />
              <span className="text-[10px] font-mono text-card-foreground">{tierSummary.t1}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: TIER_COLORS["Tier-2"] }} />
              <span className="text-[10px] font-mono text-card-foreground">{tierSummary.t2}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: TIER_COLORS["Tier-3"] }} />
              <span className="text-[10px] font-mono text-card-foreground">{tierSummary.t3}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: TIER_COLORS["Not viable"] }} />
              <span className="text-[10px] font-mono text-card-foreground">{tierSummary.nv}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-[400px] border-l border-border flex flex-col bg-background">
        {/* Header */}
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
                <SelectTrigger className="h-8 text-xs bg-secondary/40 border-border">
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
            <div className="px-3 py-2 space-y-0.5">
              {sortedClusters.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MapPin className="w-8 h-8 text-muted-foreground/30 mb-3" />
                  <p className="text-sm text-muted-foreground">No clusters match your filters.</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">Try expanding your tier selection or break-even range.</p>
                </div>
              ) : (
                sortedClusters.slice(0, 60).map((c, i) => (
                  <button
                    key={c.cluster_id}
                    onClick={() => handleSelectCluster(c)}
                    className="w-full flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-secondary/50 transition-colors text-left group"
                  >
                    <span className="text-[10px] font-mono text-muted-foreground/50 w-4">{i + 1}</span>
                    <div
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: TIER_COLORS[c.tier] }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-foreground">{c.district}</span>
                        <TierBadge tier={c.tier} />
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {c.building_count} bldgs | {c.unit_count} units | BE {formatPercent(c.break_even_adoption)}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground/40 group-hover:text-muted-foreground transition-colors">
                      {formatEur(c.modeled_profit_horizon_eur)}
                    </span>
                    <ChevronRight className="w-3 h-3 text-muted-foreground/20 group-hover:text-muted-foreground/50 transition-colors" />
                  </button>
                ))
              )}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  )
}

// ── Cluster Detail Drawer ──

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
            <span className="text-base font-bold text-foreground">{cluster.district}</span>
            <TierBadge tier={cluster.tier} />
          </div>
          <span className="text-xs text-muted-foreground font-mono">{cluster.cluster_id} | {cluster.building_count} buildings</span>
        </div>
        <Button variant="ghost" size="icon" className="w-7 h-7" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5">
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
          <div className="space-y-1">
            {[
              { label: "EPC F share", value: formatPercent(cluster.epc_f_share) },
              { label: "EPC G share", value: formatPercent(cluster.epc_g_share) },
              { label: "Pre-1919 share", value: formatPercent(cluster.pre_1919_share) },
              { label: "Corporate owner share", value: formatPercent(cluster.corporate_owner_share) },
              { label: "Mean intensity", value: `${cluster.mean_intensity_kwh_m2} kWh/m\u00B2` },
              { label: "Insulation deficiency", value: formatPercent(cluster.insulation_deficiency_share) },
            ].map(row => (
              <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-border/30">
                <span className="text-xs text-muted-foreground">{row.label}</span>
                <span className="text-xs font-mono text-foreground">{row.value}</span>
              </div>
            ))}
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
                  : cluster.tier === "Tier-3"
                    ? "Low viability under current assumptions. Scenario adjustments or subsidy programs may improve the case."
                    : "Not economically viable under current assumptions. Monitor for policy changes or infrastructure cost reductions."}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="buildings" className="mt-3">
          {buildings.length === 0 ? (
            <div className="text-center py-8">
              <Building2 className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No buildings loaded for this cluster.</p>
              <p className="text-[10px] text-muted-foreground/60 mt-1">Buildings are loaded for the first 500 records.</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {buildings.map(b => (
                <Card key={b.building_id} className="bg-secondary/20 border-border/30">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-foreground truncate max-w-[220px]">{b.address_label}</span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">{b.epc_rating || "N/A"}</Badge>
                    </div>
                    <div className="flex items-center gap-2.5 text-[10px] text-muted-foreground">
                      <span>{b.year_built}</span>
                      <span>{b.unit_count} units</span>
                      <span>{b.heating_type}</span>
                      <span className="font-mono">{formatKwh(b.annual_heating_kwh)}</span>
                    </div>
                  </CardContent>
                </Card>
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
              <div><div className="text-[10px] text-muted-foreground font-medium">Metric</div></div>
              <div><div className="text-[10px] text-muted-foreground font-medium">Baseline</div></div>
              <div><div className="text-[10px] text-muted-foreground font-medium">Current</div></div>
            </div>
            {[
              { m: "Break-even", base: formatPercent(cluster.break_even_adoption), current: formatPercent(cluster.break_even_adoption) },
              { m: "Profit", base: `\u20AC${formatEur(cluster.modeled_profit_horizon_eur)}`, current: `\u20AC${formatEur(cluster.modeled_profit_horizon_eur)}` },
              { m: "Tier", base: cluster.tier, current: cluster.tier },
            ].map(r => (
              <div key={r.m} className="grid grid-cols-3 gap-2 text-center py-1 border-t border-border/30">
                <div className="text-xs text-foreground text-left">{r.m}</div>
                <div className="text-[10px] font-mono text-muted-foreground">{r.base}</div>
                <div className="text-[10px] font-mono text-foreground">{r.current}</div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
