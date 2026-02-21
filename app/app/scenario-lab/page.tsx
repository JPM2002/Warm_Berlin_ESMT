"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { TierBadge } from "@/components/tier-badge"
import { DEFAULT_SCENARIO } from "@/lib/mock-data"
import { useClusters } from "@/hooks/use-data"
import { recomputeCluster, formatEur, formatKwh, formatPercent } from "@/lib/calculations"
import {
  FlaskConical, Save, RotateCcw, Info, TrendingUp, AlertTriangle
} from "lucide-react"
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger
} from "@/components/ui/tooltip"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
  ScatterChart, Scatter, Cell, Tooltip as RechartsTooltip
} from "recharts"
import type { ScenarioParams, Tier } from "@/lib/types"

function FormulaInfo({ formula }: { formula: string }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Info className="w-3.5 h-3.5 text-muted-foreground/40 hover:text-muted-foreground" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-sm">
          <p className="text-xs font-mono whitespace-pre-wrap">{formula}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export default function ScenarioLabPage() {
  const { data: baseClusters = [] } = useClusters()

  const [params, setParams] = useState<ScenarioParams>({
    horizon_years: DEFAULT_SCENARIO.horizon_years,
    margin_eur_per_kwh: DEFAULT_SCENARIO.margin_eur_per_kwh,
    infra_cost_base_eur: DEFAULT_SCENARIO.infra_cost_base_eur,
    infra_cost_per_building_eur: DEFAULT_SCENARIO.infra_cost_per_building_eur,
    adoption_assumption: DEFAULT_SCENARIO.adoption_assumption,
    tier_thresholds: { ...DEFAULT_SCENARIO.tier_thresholds },
    scoring_weights: { w_profit: 0.4, w_adoption: 0.35, w_density: 0.25 },
  })

  const [notes, setNotes] = useState("")

  // Baseline clusters (always computed from DEFAULT_SCENARIO)
  const baselineResults = useMemo(() => {
    const baseParams: ScenarioParams = {
      ...params,
      horizon_years: DEFAULT_SCENARIO.horizon_years,
      margin_eur_per_kwh: DEFAULT_SCENARIO.margin_eur_per_kwh,
      infra_cost_base_eur: DEFAULT_SCENARIO.infra_cost_base_eur,
      infra_cost_per_building_eur: DEFAULT_SCENARIO.infra_cost_per_building_eur,
      adoption_assumption: DEFAULT_SCENARIO.adoption_assumption,
      tier_thresholds: { ...DEFAULT_SCENARIO.tier_thresholds },
    }
    const recomputed = baseClusters.map(c => recomputeCluster(c, baseParams))
    return {
      tier1: recomputed.filter(c => c.tier === "Tier-1").length,
      tier2: recomputed.filter(c => c.tier === "Tier-2").length,
      tier3: recomputed.filter(c => c.tier === "Tier-3").length,
      notViable: recomputed.filter(c => c.tier === "Not viable").length,
    }
  }, [baseClusters])

  // Current scenario clusters
  const scenarioClusters = useMemo(() => {
    return baseClusters.map(c => recomputeCluster(c, params))
  }, [baseClusters, params])

  const currentResults = useMemo(() => ({
    tier1: scenarioClusters.filter(c => c.tier === "Tier-1").length,
    tier2: scenarioClusters.filter(c => c.tier === "Tier-2").length,
    tier3: scenarioClusters.filter(c => c.tier === "Tier-3").length,
    notViable: scenarioClusters.filter(c => c.tier === "Not viable").length,
  }), [scenarioClusters])

  // Histogram data
  const histogramData = useMemo(() => {
    const buckets = Array.from({ length: 20 }, (_, i) => ({
      range: `${(i * 5)}%`,
      count: 0,
      rangeStart: i * 5,
    }))
    scenarioClusters.forEach(c => {
      const idx = Math.min(Math.floor(c.break_even_adoption * 100 / 5), 19)
      if (idx >= 0) buckets[idx].count++
    })
    return buckets.filter(b => b.count > 0)
  }, [scenarioClusters])

  // Scatter data
  const scatterData = useMemo(() => {
    return scenarioClusters.slice(0, 100).map(c => ({
      x: c.annual_heating_kwh / 1e6,
      y: c.break_even_adoption * 100,
      tier: c.tier,
      id: c.cluster_id,
    }))
  }, [scenarioClusters])

  const TIER_SCATTER_COLORS: Record<Tier, string> = {
    "Tier-1": "#22c55e",
    "Tier-2": "#eab308",
    "Tier-3": "#f97316",
    "Not viable": "#ef4444",
  }

  const reset = () => {
    setParams({
      horizon_years: DEFAULT_SCENARIO.horizon_years,
      margin_eur_per_kwh: DEFAULT_SCENARIO.margin_eur_per_kwh,
      infra_cost_base_eur: DEFAULT_SCENARIO.infra_cost_base_eur,
      infra_cost_per_building_eur: DEFAULT_SCENARIO.infra_cost_per_building_eur,
      adoption_assumption: DEFAULT_SCENARIO.adoption_assumption,
      tier_thresholds: { ...DEFAULT_SCENARIO.tier_thresholds },
      scoring_weights: { w_profit: 0.4, w_adoption: 0.35, w_density: 0.25 },
    })
  }

  const weightsSum = params.scoring_weights.w_profit + params.scoring_weights.w_adoption + params.scoring_weights.w_density
  const weightsValid = Math.abs(weightsSum - 1) < 0.01

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-primary" /> Scenario Lab
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Real-time simulation with transparent formulas</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={reset} className="gap-2 border-border text-foreground">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </Button>
          <Button size="sm" className="gap-2 bg-primary text-primary-foreground">
            <Save className="w-3.5 h-3.5" /> Save Scenario
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr_320px] gap-6">
        {/* Left: Parameter Controls */}
        <div className="space-y-4">
          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground">Revenue Parameters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs text-muted-foreground">Horizon (years)</Label>
                  <FormulaInfo formula="lifetime_revenue = annual_kwh * margin * horizon_years" />
                </div>
                <Input
                  type="number" value={params.horizon_years}
                  onChange={e => setParams(p => ({ ...p, horizon_years: Number(e.target.value) }))}
                  className="h-8 text-sm font-mono bg-secondary/30 border-border text-foreground"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs text-muted-foreground">Margin (EUR/kWh)</Label>
                  <FormulaInfo formula="Revenue per kWh sold over the connection" />
                </div>
                <Input
                  type="number" step="0.001" value={params.margin_eur_per_kwh}
                  onChange={e => setParams(p => ({ ...p, margin_eur_per_kwh: Number(e.target.value) }))}
                  className="h-8 text-sm font-mono bg-secondary/30 border-border text-foreground"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground">Infrastructure Costs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs text-muted-foreground">Base Cost (EUR)</Label>
                  <FormulaInfo formula="infra_cost = base + per_building * building_count" />
                </div>
                <Input
                  type="number" value={params.infra_cost_base_eur}
                  onChange={e => setParams(p => ({ ...p, infra_cost_base_eur: Number(e.target.value) }))}
                  className="h-8 text-sm font-mono bg-secondary/30 border-border text-foreground"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Per Building (EUR)</Label>
                <Input
                  type="number" value={params.infra_cost_per_building_eur}
                  onChange={e => setParams(p => ({ ...p, infra_cost_per_building_eur: Number(e.target.value) }))}
                  className="h-8 text-sm font-mono bg-secondary/30 border-border text-foreground"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground">Adoption & Thresholds</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs text-muted-foreground">Adoption Assumption</Label>
                  <span className="text-xs font-mono text-foreground">{((params.adoption_assumption ?? 0) * 100).toFixed(0)}%</span>
                </div>
                <Slider
                  value={[((params.adoption_assumption ?? 0) * 100)]}
                  onValueChange={([v]) => setParams(p => ({ ...p, adoption_assumption: v / 100 }))}
                  max={100} step={5}
                />
                <FormulaInfo formula="profit = adoption * lifetime_revenue - infra_cost" />
              </div>
              <Separator className="bg-border/50" />
              {(["tier1_max_adoption", "tier2_max_adoption", "tier3_max_adoption"] as const).map(k => (
                <div key={k}>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="text-xs text-muted-foreground">{k.replace(/_/g, " ").replace("max", "Max")}</Label>
                    <span className="text-xs font-mono text-foreground">{(params.tier_thresholds[k] * 100).toFixed(0)}%</span>
                  </div>
                  <Slider
                    value={[params.tier_thresholds[k] * 100]}
                    onValueChange={([v]) => setParams(p => ({
                      ...p,
                      tier_thresholds: { ...p.tier_thresholds, [k]: v / 100 }
                    }))}
                    max={100} step={5}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground flex items-center gap-2">
                Scoring Weights
                {!weightsValid && <Badge variant="destructive" className="text-[10px]">Sum != 1.0</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(["w_profit", "w_adoption", "w_density"] as const).map(k => (
                <div key={k}>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-xs text-muted-foreground">{k.replace("w_", "")}</Label>
                    <span className="text-xs font-mono text-foreground">{params.scoring_weights[k].toFixed(2)}</span>
                  </div>
                  <Slider
                    value={[params.scoring_weights[k] * 100]}
                    onValueChange={([v]) => setParams(p => ({
                      ...p,
                      scoring_weights: { ...p.scoring_weights, [k]: v / 100 }
                    }))}
                    max={100} step={5}
                  />
                </div>
              ))}
              <div className="text-xs font-mono text-muted-foreground">
                Sum: {weightsSum.toFixed(2)} {weightsValid ? "" : "(must equal 1.0)"}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground">Scenario Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Describe your scenario assumptions..."
                className="text-sm bg-secondary/30 border-border text-foreground min-h-[80px]"
              />
            </CardContent>
          </Card>
        </div>

        {/* Center: Results */}
        <div className="space-y-4">
          {/* Tier Counts */}
          <div className="grid grid-cols-4 gap-3">
            {(["Tier-1", "Tier-2", "Tier-3", "Not viable"] as const).map(tier => {
              const count = tier === "Tier-1" ? currentResults.tier1 : tier === "Tier-2" ? currentResults.tier2 : tier === "Tier-3" ? currentResults.tier3 : currentResults.notViable
              return (
                <Card key={tier} className="bg-card border-border/60">
                  <CardContent className="pt-3 pb-2 px-3 text-center">
                    <TierBadge tier={tier} />
                    <div className="mt-2 text-2xl font-bold font-mono text-card-foreground">{count}</div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Break-even Distribution */}
          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground flex items-center gap-2">
                Break-even Adoption Distribution
                <FormulaInfo formula="break_even = infra_cost / lifetime_revenue\nClamped to [0, 1.5]" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histogramData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="range" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "hsl(var(--card-foreground))"
                      }}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Scatter Plot */}
          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground flex items-center gap-2">
                Annual kWh vs Break-even Adoption
                <FormulaInfo formula="x = annual_heating_kwh (MWh)\ny = break_even_adoption (%)" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" dataKey="x" name="Annual MWh" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis type="number" dataKey="y" name="Break-even %" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "hsl(var(--card-foreground))"
                      }}
                    />
                    <Scatter data={scatterData}>
                      {scatterData.map((entry, i) => (
                        <Cell key={`cell-${i}`} fill={TIER_SCATTER_COLORS[entry.tier as Tier]} fillOpacity={0.7} />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-center gap-4 mt-3">
                {Object.entries(TIER_SCATTER_COLORS).map(([tier, color]) => (
                  <div key={tier} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                    <span className="text-xs text-muted-foreground">{tier}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Comparison */}
        <div className="space-y-4">
          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground">Baseline vs Current</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground border-b border-border/50 pb-2">
                  <span>Metric</span>
                  <span className="text-center">Baseline</span>
                  <span className="text-center">Current</span>
                </div>
                {[
                  { label: "Tier-1", base: baselineResults.tier1, current: currentResults.tier1 },
                  { label: "Tier-2", base: baselineResults.tier2, current: currentResults.tier2 },
                  { label: "Tier-3", base: baselineResults.tier3, current: currentResults.tier3 },
                  { label: "Not viable", base: baselineResults.notViable, current: currentResults.notViable },
                ].map(row => {
                  const delta = row.current - row.base
                  return (
                    <div key={row.label} className="grid grid-cols-3 gap-2 items-center py-1.5 border-b border-border/30">
                      <span className="text-xs text-foreground">{row.label}</span>
                      <span className="text-xs font-mono text-muted-foreground text-center">{row.base}</span>
                      <div className="text-center flex items-center justify-center gap-1">
                        <span className="text-xs font-mono text-foreground">{row.current}</span>
                        {delta !== 0 && (
                          <span className={`text-[10px] font-mono ${delta > 0 ? "text-tier-1" : "text-tier-not-viable"}`}>
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground">Current Parameters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-xs">
                {[
                  { label: "Horizon", value: `${params.horizon_years} years` },
                  { label: "Margin", value: `\u20AC${params.margin_eur_per_kwh}/kWh` },
                  { label: "Infra base", value: `\u20AC${formatEur(params.infra_cost_base_eur)}` },
                  { label: "Infra/building", value: `\u20AC${formatEur(params.infra_cost_per_building_eur)}` },
                  { label: "Adoption", value: params.adoption_assumption ? `${(params.adoption_assumption * 100).toFixed(0)}%` : "Auto" },
                  { label: "Tier-1 max", value: `${(params.tier_thresholds.tier1_max_adoption * 100).toFixed(0)}%` },
                  { label: "Tier-2 max", value: `${(params.tier_thresholds.tier2_max_adoption * 100).toFixed(0)}%` },
                  { label: "Tier-3 max", value: `${(params.tier_thresholds.tier3_max_adoption * 100).toFixed(0)}%` },
                ].map(r => (
                  <div key={r.label} className="flex justify-between py-1 border-b border-border/30">
                    <span className="text-muted-foreground">{r.label}</span>
                    <span className="font-mono text-foreground">{r.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-card-foreground flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-chart-2" /> Formula Reference
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-xs font-mono text-muted-foreground bg-secondary/20 rounded-md p-3">
                <p>{'lifetime_rev = kwh * margin * years'}</p>
                <p>{'infra = base + per_bldg * count'}</p>
                <p>{'break_even = infra / lifetime_rev'}</p>
                <p>{'profit = adoption * rev - infra'}</p>
                <p>{'score = w_p*norm(profit) + w_a*norm(1-BE) + w_d*norm(kwh)'}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
